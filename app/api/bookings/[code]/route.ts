import { NextRequest, NextResponse } from "next/server";
import { ResultSetHeader } from "mysql2";
import pool, { query, queryOne } from "@/lib/db";
import { expirePendingBookings } from "@/lib/booking-expiry";

// GET /api/bookings/[code]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    await expirePendingBookings();
    const booking = await queryOne<Record<string, unknown>>(
      `SELECT bk.id, bk.booking_code, bk.contact_name, bk.contact_phone, bk.contact_email,
              bk.total_price, bk.discount_amount, bk.payment_status, bk.promo_code, bk.booked_at,
              (UNIX_TIMESTAMP(bk.booked_at) + 86400) * 1000 AS expires_at_ms,
              o.name AS operator_name, o.icon AS operator_icon,
              o.color AS operator_color,
              b.bus_class,
              TIME_FORMAT(s.departure_time,'%H:%i') AS departure_time,
              TIME_FORMAT(s.arrival_time,  '%H:%i') AS arrival_time,
              s.duration_text,
              DATE_FORMAT(s.depart_date,'%Y-%m-%d') AS depart_date,
              r.from_city, r.to_city
       FROM bookings bk
       JOIN schedules s  ON s.id = bk.schedule_id
       JOIN buses b      ON b.id = s.bus_id
       JOIN operators o  ON o.id = b.operator_id
       JOIN routes r     ON r.id = s.route_id
       WHERE bk.booking_code = ?`,
      [code]
    );

    if (!booking) {
      return NextResponse.json({ success: false, message: "Kode booking tidak ditemukan" }, { status: 404 });
    }

    const passengers = await query(
      `SELECT * FROM passengers WHERE booking_id = ? ORDER BY seat_number`,
      [booking.id as number]
    );

    const { expires_at_ms, ...details } = booking;
    return NextResponse.json({ success: true, data: {
      ...details, expires_at: new Date(Number(expires_at_ms)).toISOString(), passengers,
    } });
  } catch (err) {
    console.error("[GET /api/bookings/[code]]", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil detail booking" }, { status: 500 });
  }
}

// PATCH /api/bookings/[code] — cancel
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const { action } = await req.json();

    if (action === "cancel") {
      await expirePendingBookings();
      const [result] = await pool.execute<ResultSetHeader>(
        `UPDATE bookings SET payment_status = 'cancelled'
         WHERE booking_code = ? AND payment_status = 'pending'
           AND UNIX_TIMESTAMP(booked_at) > UNIX_TIMESTAMP() - 86400`,
        [code]
      );
      if (result.affectedRows === 0) {
        const booking = await queryOne<{ payment_status: string }>(
          "SELECT payment_status FROM bookings WHERE booking_code = ?",
          [code]
        );
        if (!booking) {
          return NextResponse.json({ success: false, message: "Kode booking tidak ditemukan" }, { status: 404 });
        }
        return NextResponse.json({
          success: false,
          message: booking.payment_status === "paid"
            ? "Booking yang sudah lunas tidak dapat dibatalkan."
            : "Hanya booking yang belum lunas dan belum kedaluwarsa yang dapat dibatalkan.",
        }, { status: 409 });
      }
      return NextResponse.json({ success: true, message: "Booking dibatalkan" });
    }
    return NextResponse.json({ success: false, message: "Action tidak dikenal" }, { status: 400 });
  } catch (err) {
    console.error("[PATCH /api/bookings/[code]]", err);
    return NextResponse.json({ success: false, message: "Gagal update booking" }, { status: 500 });
  }
}
