import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { expirePendingBookings } from "@/lib/booking-expiry";

// GET /api/payment/status?booking_code=BG-XXXXXXXX
// Polling: cek apakah pembayaran sudah selesai
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const bookingCode = searchParams.get("booking_code");

    if (!bookingCode) {
      return NextResponse.json({ success: false, message: "booking_code diperlukan" }, { status: 400 });
    }
    await expirePendingBookings();

    const booking = await queryOne<{
      booking_code: string;
      payment_status: string;
      payment_method: string | null;
      paid_at: string | null;
      total_price: number;
    }>(
      `SELECT booking_code, payment_status, payment_method, paid_at, total_price
       FROM bookings WHERE booking_code = ?`,
      [bookingCode]
    );

    if (!booking) {
      return NextResponse.json({ success: false, message: "Booking tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: {
      booking_code: booking.booking_code,
      payment_status: booking.payment_status,
      payment_method: booking.payment_method,
      paid_at: booking.paid_at,
      total_price: booking.total_price,
    } });
  } catch (err) {
    console.error("[GET /api/payment/status]", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil status" }, { status: 500 });
  }
}
