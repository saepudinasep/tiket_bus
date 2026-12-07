import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { PromoCode } from "@/types";

export async function GET() {
  try {
    const promo = await queryOne<Pick<PromoCode, "code" | "discount_pct">>(
      `SELECT p.code, p.discount_pct FROM promo_banner pb
       JOIN promo_codes p ON p.id = pb.promo_id
       WHERE pb.id = 1 AND p.is_active = 1
         AND CURDATE() BETWEEN p.valid_from AND p.valid_until
         AND p.used_count < p.max_uses`,
    );
    return NextResponse.json({ success: true, data: promo });
  } catch (error) {
    console.error("[GET /api/promo]", error);
    return NextResponse.json({ success: false, message: "Gagal memuat promo" }, { status: 500 });
  }
}

// POST /api/promo — validasi kode promo
export async function POST(req: NextRequest) {
  try {
    const { code, total_price } = await req.json();
    if (!code) {
      return NextResponse.json({ success: false, message: "Kode promo kosong" }, { status: 400 });
    }

    const promo = await queryOne<PromoCode>(
      `SELECT * FROM promo_codes
       WHERE code = ? AND is_active = 1
         AND CURDATE() BETWEEN valid_from AND valid_until
         AND used_count < max_uses`,
      [code.toUpperCase()]
    );

    if (!promo) {
      return NextResponse.json({ success: false, message: "Kode promo tidak valid atau sudah habis" });
    }

    const discount = Math.round(Number(total_price) * (promo.discount_pct / 100));
    return NextResponse.json({
      success: true,
      data: {
        code: promo.code,
        discount_pct: promo.discount_pct,
        discount_amount: discount,
        final_price: Number(total_price) - discount,
      },
      message: `Promo berhasil! Hemat ${promo.discount_pct}%`,
    });
  } catch (err) {
    console.error("[POST /api/promo]", err);
    return NextResponse.json({ success: false, message: "Gagal validasi promo" }, { status: 500 });
  }
}
