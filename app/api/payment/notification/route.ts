import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ message: "Notifikasi pembayaran online tidak lagi digunakan." }, { status: 410 });
}
