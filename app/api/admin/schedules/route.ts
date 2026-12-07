import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-access";
import { query } from "@/lib/db";
import { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { activeBookingCondition, expirePendingBookings } from "@/lib/booking-expiry";

// GET — list semua jadwal
export async function GET(req: NextRequest) {
  const access = await authorizeAdmin(req, "schedules.view");
  if (access.error) return access.error;

  try {
    await expirePendingBookings();
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = 20;
    const offset = (page - 1) * limit;

    const whereDate = date ? "AND s.depart_date = ?" : "";
    const params: unknown[] = date ? [date, limit, offset] : [limit, offset];

    const rows = await query(
      `SELECT
         s.id, DATE_FORMAT(s.depart_date,'%Y-%m-%d') AS depart_date,
         TIME_FORMAT(s.departure_time,'%H:%i') AS departure_time,
         TIME_FORMAT(s.arrival_time,'%H:%i')   AS arrival_time,
         s.duration_text, s.price, s.status,
         o.name AS operator_name, o.icon AS operator_icon,
         b.bus_class, b.total_seats, b.plate_number,
         r.from_city, r.to_city,
         COALESCE((
           SELECT COUNT(DISTINCT p.seat_number)
           FROM passengers p JOIN bookings bk ON bk.id=p.booking_id
           WHERE bk.schedule_id=s.id AND ${activeBookingCondition("bk")}
         ),0) AS booked_seats,
         COALESCE((
           SELECT COUNT(*) FROM bookings bk
           WHERE bk.schedule_id=s.id AND bk.payment_status='paid'
         ),0) AS total_bookings
       FROM schedules s
       JOIN buses b     ON b.id = s.bus_id
       JOIN operators o ON o.id = b.operator_id
       JOIN routes r    ON r.id = s.route_id
       WHERE 1=1 ${whereDate}
       ORDER BY s.depart_date DESC, s.departure_time ASC
       LIMIT ? OFFSET ?`,
      params
    );

    const [countRow] = await query<{ total: number }>(
      `SELECT COUNT(*) AS total FROM schedules s WHERE 1=1 ${whereDate}`,
      date ? [date] : []
    );

    return NextResponse.json({
      success: true,
      data: rows,
      pagination: { page, limit, total: countRow?.total ?? 0, pages: Math.ceil((countRow?.total ?? 0) / limit) },
    });
  } catch (err) {
    console.error("[GET /api/admin/schedules]", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil jadwal" }, { status: 500 });
  }
}

// POST — tambah jadwal baru
export async function POST(req: NextRequest) {
  const access = await authorizeAdmin(req, "schedules.manage");
  if (access.error) return access.error;

  try {
    const body = await req.json();
    const { bus_id, route_id, departure_time, arrival_time, duration_text, price, depart_date, repeat_days } = body;

    if (!bus_id || !route_id || !departure_time || !arrival_time || !price || !depart_date) {
      return NextResponse.json({ success: false, message: "Data tidak lengkap" }, { status: 400 });
    }

    // Cek duplikat: bus & jam & tanggal sama
    const existing = await query(
      `SELECT id FROM schedules WHERE bus_id=? AND departure_time=? AND depart_date=? AND status != 'cancelled' LIMIT 1`,
      [bus_id, departure_time, depart_date]
    );
    if (existing.length > 0) {
      return NextResponse.json({ success: false, message: "Jadwal dengan bus & jam ini sudah ada untuk tanggal tersebut" }, { status: 409 });
    }

    const insertedIds: number[] = [];

    // Jika repeat_days > 1, buat jadwal untuk beberapa hari ke depan
    const days = Math.min(parseInt(repeat_days || "1"), 30);
    for (let i = 0; i < days; i++) {
      const targetDate = new Date(depart_date);
      targetDate.setDate(targetDate.getDate() + i);
      const dateStr = targetDate.toISOString().split("T")[0];

      // Skip jika sudah ada
      const dup = await query(
        `SELECT id FROM schedules WHERE bus_id=? AND departure_time=? AND depart_date=?`,
        [bus_id, departure_time, dateStr]
      );
      if (dup.length > 0) continue;

      const [res] = await pool.execute<ResultSetHeader>(
        `INSERT INTO schedules (bus_id, route_id, departure_time, arrival_time, duration_text, price, depart_date, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`,
        [bus_id, route_id, departure_time, arrival_time, duration_text || "—", price, dateStr]
      );
      insertedIds.push(res.insertId);
    }

    return NextResponse.json({
      success: true,
      data: { inserted: insertedIds.length, ids: insertedIds },
      message: `${insertedIds.length} jadwal berhasil ditambahkan`,
    }, { status: 201 });

  } catch (err) {
    console.error("[POST /api/admin/schedules]", err);
    return NextResponse.json({ success: false, message: "Gagal menambah jadwal" }, { status: 500 });
  }
}
