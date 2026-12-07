import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-access";
import { query, queryOne } from "@/lib/db";
import pool from "@/lib/db";
import { ResultSetHeader } from "mysql2";
import { activeBookingCondition, expirePendingBookings } from "@/lib/booking-expiry";

type Params = { params: Promise<{ id: string }> };

// GET — detail 1 jadwal
export async function GET(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "schedules.view");
  if (access.error) return access.error;

  const { id } = await params;
  const row = await queryOne(
    `SELECT s.*, TIME_FORMAT(s.departure_time,'%H:%i') AS dep_fmt,
            TIME_FORMAT(s.arrival_time,'%H:%i') AS arr_fmt,
            DATE_FORMAT(s.depart_date,'%Y-%m-%d') AS date_fmt,
            o.name AS operator_name, b.bus_class, b.total_seats,
            r.from_city, r.to_city
     FROM schedules s
     JOIN buses b ON b.id=s.bus_id JOIN operators o ON o.id=b.operator_id
     JOIN routes r ON r.id=s.route_id WHERE s.id=?`,
    [id]
  );
  if (!row) return NextResponse.json({ success: false, message: "Jadwal tidak ditemukan" }, { status: 404 });
  return NextResponse.json({ success: true, data: row });
}

// PATCH — update jadwal
export async function PATCH(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "schedules.manage");
  if (access.error) return access.error;

  const { id } = await params;
  const body = await req.json();
  const { departure_time, arrival_time, duration_text, price, status } = body;

  await pool.execute<ResultSetHeader>(
    `UPDATE schedules SET
       departure_time = COALESCE(?, departure_time),
       arrival_time   = COALESCE(?, arrival_time),
       duration_text  = COALESCE(?, duration_text),
       price          = COALESCE(?, price),
       status         = COALESCE(?, status)
     WHERE id = ?`,
    [departure_time || null, arrival_time || null, duration_text || null, price || null, status || null, id]
  );

  return NextResponse.json({ success: true, message: "Jadwal berhasil diupdate" });
}

// DELETE — hapus jadwal (hanya admin/superadmin, tidak bisa jika sudah ada booking)
export async function DELETE(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "schedules.manage");
  if (access.error) return access.error;

  const { id } = await params;

  // Cek booking aktif
  await expirePendingBookings();
  const [booked] = await query<{ count: number }>(
    `SELECT COUNT(*) AS count FROM bookings bk WHERE schedule_id=? AND ${activeBookingCondition("bk")}`,
    [id]
  );
  if ((booked?.count ?? 0) > 0) {
    return NextResponse.json({ success: false, message: "Tidak bisa hapus — jadwal ini sudah memiliki booking aktif. Batalkan terlebih dahulu." }, { status: 409 });
  }

  await query(`DELETE FROM schedules WHERE id=?`, [id]);
  return NextResponse.json({ success: true, message: "Jadwal berhasil dihapus" });
}
