import { NextRequest, NextResponse } from "next/server";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-access";
import { expirePendingBookings } from "@/lib/booking-expiry";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const access = await authorizeAdmin(req, "bookings.manage");
  if (access.error) return access.error;
  try {
    const body = await req.json();
    if (body.action !== "confirm_payment") {
      return NextResponse.json({ success: false, message: "Tindakan tidak dikenal" }, { status: 400 });
    }
    const { code } = await params;
    const connection = await pool.getConnection();
    let confirmed = false;
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute<(RowDataPacket & { bus_id: number })[]>(
        `SELECT s.bus_id FROM bookings bk JOIN schedules s ON s.id = bk.schedule_id WHERE bk.booking_code = ?`,
        [code]
      );
      if (rows[0]) {
        await connection.execute("SELECT id FROM buses WHERE id = ? FOR UPDATE", [rows[0].bus_id]);
        const [result] = await connection.execute<ResultSetHeader>(
          `UPDATE bookings SET payment_status = 'paid', payment_method = 'manual', paid_at = NOW()
           WHERE booking_code = ? AND payment_status = 'pending'
             AND UNIX_TIMESTAMP(booked_at) > UNIX_TIMESTAMP() - 86400`,
          [code]
        );
        confirmed = result.affectedRows > 0;
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    if (!confirmed) {
      await expirePendingBookings();
      return NextResponse.json({ success: false, message: "Booking tidak ditemukan, sudah diproses, atau telah kedaluwarsa." }, { status: 409 });
    }
    return NextResponse.json({ success: true, message: "Pembayaran manual berhasil dikonfirmasi." });
  } catch (error) {
    console.error("[PATCH /api/admin/bookings]", error);
    return NextResponse.json({ success: false, message: "Gagal mengonfirmasi pembayaran." }, { status: 500 });
  }
}
