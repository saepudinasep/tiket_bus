import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { Schedule } from "@/types";
import { activeBookingCondition, expirePendingBookings } from "@/lib/booking-expiry";

// GET /api/buses?from=Jakarta&to=Bandung&date=2024-12-01&pax=2
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const from  = searchParams.get("from")  || "";
    const to    = searchParams.get("to")    || "";
    const date  = searchParams.get("date")  || new Date().toISOString().split("T")[0];
    await expirePendingBookings();

    const sql = `
      SELECT
        s.id, s.bus_id, s.route_id,
        TIME_FORMAT(s.departure_time, '%H:%i') AS departure_time,
        TIME_FORMAT(s.arrival_time,   '%H:%i') AS arrival_time,
        s.duration_text, s.price,
        DATE_FORMAT(s.depart_date, '%Y-%m-%d') AS depart_date,
        s.status,
        o.name       AS operator_name,
        o.icon       AS operator_icon,
        o.color      AS operator_color,
        o.bg_color   AS operator_bg,
        b.bus_class,
        b.total_seats,
        b.facilities,
        r.from_city,
        r.to_city,
        -- hitung kursi tersedia
        (b.total_seats - COALESCE((
          SELECT COUNT(DISTINCT p.seat_number)
          FROM passengers p
          JOIN bookings bk ON bk.id = p.booking_id
          JOIN schedules s2 ON s2.id = bk.schedule_id
          WHERE s2.bus_id = s.bus_id AND s2.depart_date = s.depart_date AND s2.departure_time = s.departure_time
            AND ${activeBookingCondition("bk")}
        ), 0)) AS available_seats
      FROM schedules s
      JOIN buses     b ON b.id = s.bus_id
      JOIN operators o ON o.id = b.operator_id
      JOIN routes    r ON r.id = s.route_id
      WHERE s.status = 'active'
        AND s.depart_date = ?
        AND (? = '' OR r.from_city LIKE ?)
        AND (? = '' OR r.to_city   LIKE ?)
      ORDER BY s.departure_time ASC
    `;

    const rows = await query<Schedule & { available_seats: number }>(sql, [
      date,
      from, `%${from}%`,
      to,   `%${to}%`,
    ]);

    // Parse JSON facilities
    const result = rows.map((r) => ({
      ...r,
      facilities: typeof r.facilities === "string"
        ? JSON.parse(r.facilities)
        : r.facilities,
      price: Number(r.price),
      available_seats: Number(r.available_seats),
    }));

    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    console.error("[GET /api/buses]", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil data bus" }, { status: 500 });
  }
}
