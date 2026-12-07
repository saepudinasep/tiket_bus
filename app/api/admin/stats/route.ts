import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-access";
import { queryOne, query } from "@/lib/db";
import { expirePendingBookings } from "@/lib/booking-expiry";

export async function GET(req: NextRequest) {
  const access = await authorizeAdmin(req, "dashboard.view");
  if (access.error) return access.error;
  const showRevenue = access.user.permissions.includes("dashboard.revenue");

  try {
    await expirePendingBookings();
    const [totalBookings, totalRevenue, todayBookings, totalPassengers] = await Promise.all([
      queryOne<{ count: number }>("SELECT COUNT(*) AS count FROM bookings WHERE payment_status='paid'"),
      showRevenue ? queryOne<{ total: number }>("SELECT COALESCE(SUM(total_price),0) AS total FROM bookings WHERE payment_status='paid'") : Promise.resolve(null),
      queryOne<{ count: number }>("SELECT COUNT(*) AS count FROM bookings WHERE DATE(booked_at)=CURDATE() AND payment_status='paid'"),
      queryOne<{ count: number }>("SELECT COUNT(*) AS count FROM passengers p JOIN bookings b ON b.id=p.booking_id WHERE b.payment_status='paid'"),
    ]);

    // Booking 7 hari terakhir
    const recentBookings = await query(
      `SELECT DATE_FORMAT(booked_at,'%d %b') AS date, COUNT(*) AS count${showRevenue ? ", SUM(total_price) AS revenue" : ""}
       FROM bookings WHERE payment_status='paid' AND booked_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
       GROUP BY DATE(booked_at) ORDER BY DATE(booked_at)`
    );

    // Rute terpopuler
    const topRoutes = await query(
      `SELECT r.from_city, r.to_city, COUNT(bk.id) AS total
       FROM bookings bk
       JOIN schedules s ON s.id = bk.schedule_id
       JOIN routes r    ON r.id = s.route_id
       WHERE bk.payment_status = 'paid'
       GROUP BY r.from_city, r.to_city
       ORDER BY total DESC LIMIT 5`
    );

    // Booking terbaru
    const latestBookings = await query(
      `SELECT bk.booking_code, bk.contact_name${showRevenue ? ", bk.total_price" : ""}, bk.payment_status, bk.booked_at,
              r.from_city, r.to_city, DATE_FORMAT(s.depart_date,'%Y-%m-%d') AS depart_date,
              TIME_FORMAT(s.departure_time,'%H:%i') AS departure_time
       FROM bookings bk
       JOIN schedules s ON s.id = bk.schedule_id
       JOIN routes r    ON r.id = s.route_id
       ORDER BY bk.booked_at DESC LIMIT 8`
    );

    return NextResponse.json({
      success: true,
      data: {
        totalBookings:   totalBookings?.count ?? 0,
        ...(showRevenue ? { totalRevenue: totalRevenue?.total ?? 0 } : {}),
        todayBookings:   todayBookings?.count  ?? 0,
        totalPassengers: totalPassengers?.count ?? 0,
        recentBookings,
        topRoutes,
        latestBookings,
      },
    });
  } catch (err) {
    console.error("[GET /api/admin/stats]", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil statistik" }, { status: 500 });
  }
}
