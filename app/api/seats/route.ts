import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { activeBookingCondition, expirePendingBookings } from "@/lib/booking-expiry";

// GET /api/seats?schedule_id=1
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const scheduleId = searchParams.get("schedule_id");
    if (!scheduleId) {
      return NextResponse.json({ success: false, message: "schedule_id diperlukan" }, { status: 400 });
    }
    await expirePendingBookings();

    // Ambil info jadwal: total_seats, bus_id, departure_time, depart_date
    const [schedInfo] = await query<{
      total_seats: number;
      bus_id: number;
      departure_time: string;
      depart_date: string;
    }>(
      `SELECT b.total_seats, s.bus_id, s.departure_time, s.depart_date
       FROM schedules s
       JOIN buses b ON b.id = s.bus_id
       WHERE s.id = ? LIMIT 1`,
      [scheduleId]
    );

    if (!schedInfo) {
      return NextResponse.json({ success: false, message: "Jadwal tidak ditemukan" }, { status: 404 });
    }

    // ----------------------------------------------------------------
    // Kursi terisi = semua booking aktif pada:
    //   bus yang SAMA + jam keberangkatan SAMA + tanggal SAMA
    // Ini mencakup schedule_id berbeda tapi bus/jam/tanggal sama
    // ----------------------------------------------------------------
    const takenRows = await query<{ seat_number: number }>(
      `SELECT DISTINCT p.seat_number
       FROM passengers p
       JOIN bookings bk ON bk.id = p.booking_id
       JOIN schedules s  ON s.id  = bk.schedule_id
       WHERE ${activeBookingCondition("bk")}
         AND s.bus_id         = ?
         AND s.departure_time = ?
         AND s.depart_date    = ?`,
      [schedInfo.bus_id, schedInfo.departure_time, schedInfo.depart_date]
    );

    const takenSeats = takenRows.map((r) => r.seat_number);
    const allSeats   = Array.from({ length: schedInfo.total_seats }, (_, i) => ({
      seat_number: i + 1,
      is_taken:    takenSeats.includes(i + 1),
    }));

    return NextResponse.json({
      success: true,
      data: {
        total:  schedInfo.total_seats,
        taken:  takenSeats,
        seats:  allSeats,
        // info debug
        bus_id:         schedInfo.bus_id,
        departure_time: schedInfo.departure_time,
        depart_date:    schedInfo.depart_date,
      },
    });
  } catch (err) {
    console.error("[GET /api/seats]", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil data kursi" }, { status: 500 });
  }
}
