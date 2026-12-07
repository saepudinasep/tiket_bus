import { NextRequest, NextResponse } from "next/server";
import pool, { query, queryOne } from "@/lib/db";
import { activeBookingCondition, expirePendingBookings } from "@/lib/booking-expiry";
import { PromoCode } from "@/types";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { authorizeAdmin } from "@/lib/admin-access";

class BookingError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

function generateCode(): string {
  return "BG-" + Math.random().toString(36).substring(2, 10).toUpperCase();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { schedule_id, passengers, contact, promo_code, expected_discount_amount } = body;
    if (!schedule_id || !Array.isArray(passengers) || !passengers.length || !contact?.name || !contact?.email || !contact?.phone) {
      return NextResponse.json({ success: false, message: "Data tidak lengkap" }, { status: 400 });
    }

    await expirePendingBookings();
    const schedule = await queryOne<{
      price: number; total_seats: number; status: string;
      bus_id: number; departure_time: string; depart_date: string;
    }>(
      `SELECT s.price, b.total_seats, s.status, s.bus_id, s.departure_time, s.depart_date
       FROM schedules s JOIN buses b ON b.id = s.bus_id WHERE s.id = ?`,
      [schedule_id]
    );
    if (!schedule) return NextResponse.json({ success: false, message: "Jadwal tidak ditemukan" }, { status: 404 });
    if (schedule.status !== "active") return NextResponse.json({ success: false, message: "Jadwal tidak tersedia" }, { status: 400 });

    const seats: number[] = passengers.map((p: { seat_number: number }) => p.seat_number);
    if (seats.some(n => !Number.isInteger(n) || n < 1 || n > schedule.total_seats) || new Set(seats).size !== seats.length) {
      return NextResponse.json({ success: false, message: "Pilihan kursi tidak valid" }, { status: 400 });
    }
    const connection = await pool.getConnection();
    let startingTransaction = false;
    let transactionStarted = false;
    let committing = false;
    let discardConnection = false;
    let bookingCode = "";
    try {
      const requiredTables = ["buses", "schedules", "bookings", "passengers", "promo_codes"];
      const [tables] = await connection.query<(RowDataPacket & { table_name: string; engine: string | null })[]>(
        `SELECT TABLE_NAME AS table_name, ENGINE AS engine FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (?, ?, ?, ?, ?)`,
        requiredTables
      );
      if (requiredTables.some(name => !tables.some(table => table.table_name === name && table.engine?.toLowerCase() === "innodb"))) {
        console.error("[POST /api/bookings] Tabel pemesanan harus menggunakan InnoDB");
        throw new BookingError("Pemesanan tidak tersedia: konfigurasi transaksi database belum siap. Hubungi admin.", 503);
      }
      startingTransaction = true;
      await connection.beginTransaction();
      startingTransaction = false;
      transactionStarted = true;
      await connection.execute("SELECT id FROM buses WHERE id = ? FOR UPDATE", [schedule.bus_id]);
      const placeholders = seats.map(() => "?").join(",");
      const [takenRows] = await connection.query<(RowDataPacket & { seat_number: number })[]>(
        `SELECT DISTINCT p.seat_number FROM passengers p
         JOIN bookings bk ON bk.id = p.booking_id JOIN schedules s ON s.id = bk.schedule_id
         WHERE ${activeBookingCondition("bk")} AND s.bus_id = ? AND s.departure_time = ? AND s.depart_date = ?
         AND p.seat_number IN (${placeholders})`,
        [schedule.bus_id, schedule.departure_time, schedule.depart_date, ...seats]
      );
      if (takenRows.length) throw new BookingError(`Kursi ${takenRows.map(r => r.seat_number).join(", ")} baru saja dipesan. Pilih kursi lain.`, 409);

      let totalPrice = Number(schedule.price) * passengers.length;
      let discountAmount = 0;
      let promoApplied: string | null = null;
      if (promo_code) {
        const [promos] = await connection.execute<(RowDataPacket & PromoCode)[]>(
          `SELECT * FROM promo_codes WHERE code = ? AND is_active = 1
           AND CURDATE() BETWEEN valid_from AND valid_until AND used_count < max_uses FOR UPDATE`,
          [promo_code.toUpperCase()]
        );
        const promo = promos[0];
        if (!promo) throw new BookingError("Promo telah berubah atau tidak lagi tersedia. Silakan periksa kembali.", 409);
        discountAmount = Math.round(totalPrice * (promo.discount_pct / 100));
        if (expected_discount_amount !== undefined && expected_discount_amount !== discountAmount) {
          throw new BookingError("Diskon promo telah berubah. Hapus dan gunakan kembali kode promo untuk melihat harga terbaru.", 409);
        }
        await connection.execute("UPDATE promo_codes SET used_count = used_count + 1 WHERE id = ?", [promo.id]);
        totalPrice -= discountAmount;
        promoApplied = promo.code;
      }

      bookingCode = generateCode();
      const [insert] = await connection.execute<ResultSetHeader>(
        `INSERT INTO bookings (booking_code, schedule_id, contact_name, contact_phone, contact_email,
          total_price, promo_code, discount_amount, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [bookingCode, schedule_id, contact.name, contact.phone, contact.email, totalPrice, promoApplied, discountAmount]
      );
      for (const p of passengers) {
        await connection.execute(
          "INSERT INTO passengers (booking_id, full_name, gender, nik, seat_number) VALUES (?, ?, ?, ?, ?)",
          [insert.insertId, p.full_name, p.gender, p.nik, p.seat_number]
        );
      }
      const [times] = await connection.execute<(RowDataPacket & { expires_at_ms: number })[]>(
        "SELECT (UNIX_TIMESTAMP(booked_at) + 86400) * 1000 AS expires_at_ms FROM bookings WHERE id = ?",
        [insert.insertId]
      );
      if (!times[0]) throw new Error("Waktu kedaluwarsa booking tidak tersedia");
      const expiresAt = new Date(Number(times[0].expires_at_ms)).toISOString();
      const response = NextResponse.json({
        success: true,
        data: { booking_code: bookingCode, total_price: totalPrice, discount_amount: discountAmount, payment_status: "pending", expires_at: expiresAt },
        message: "Booking dibuat. Selesaikan pembayaran kepada petugas dalam 24 jam.",
      }, { status: 201 });
      committing = true;
      await connection.commit();
      return response;
    } catch (error) {
      if (committing) {
        discardConnection = true;
        console.error("[POST /api/bookings] Hasil commit tidak diketahui", error);
        return NextResponse.json({
          success: false,
          outcome_unknown: true,
          message: `Status pemesanan belum dapat dipastikan. Periksa kode ${bookingCode} melalui Cek Booking atau hubungi petugas sebelum memesan ulang.`,
        }, { status: 503 });
      }
      if (startingTransaction) {
        discardConnection = true;
      } else if (transactionStarted) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          discardConnection = true;
          console.error("[POST /api/bookings] Rollback gagal", rollbackError);
        }
      }
      throw error;
    } finally {
      if (discardConnection) connection.destroy();
      else connection.release();
    }
  } catch (error) {
    if (error instanceof BookingError) return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    console.error("[POST /api/bookings]", error);
    return NextResponse.json({ success: false, message: "Gagal membuat pemesanan" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const access = await authorizeAdmin(req, "bookings.view");
  if (access.error) return access.error;
  try {
    await expirePendingBookings();
    const search = new URL(req.url).searchParams.get("search")?.trim() || "";
    const term = `%${search}%`;
    const rows = await query(
      `SELECT bk.*, o.name AS operator_name, r.from_city, r.to_city,
              TIME_FORMAT(s.departure_time,'%H:%i') AS departure_time,
              DATE_FORMAT(s.depart_date,'%Y-%m-%d') AS depart_date
       FROM bookings bk JOIN schedules s ON s.id = bk.schedule_id
       JOIN buses b ON b.id = s.bus_id JOIN operators o ON o.id = b.operator_id
       JOIN routes r ON r.id = s.route_id
       WHERE (? = '' OR bk.booking_code LIKE ? OR bk.contact_name LIKE ? OR r.from_city LIKE ? OR r.to_city LIKE ?)
       ORDER BY bk.booked_at DESC LIMIT 100`,
      [search, term, term, term, term]
    );
    return NextResponse.json({ success: true, data: rows });
  } catch (err) {
    console.error("[GET /api/bookings]", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil data" }, { status: 500 });
  }
}
