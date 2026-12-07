import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import pool, { query } from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-access";
import { isDuplicateError, parsePromoInput } from "./validation";

export async function GET(req: NextRequest) {
  const access = await authorizeAdmin(req, "promos.manage");
  if (access.error) return access.error;
  try {
    const data = await query(
      `SELECT p.id, p.code, p.discount_pct, p.max_uses, p.used_count, p.is_active,
              CASE WHEN pb.promo_id IS NULL THEN 0 ELSE 1 END AS is_featured,
              DATE_FORMAT(p.valid_from, '%Y-%m-%d') AS valid_from,
              DATE_FORMAT(p.valid_until, '%Y-%m-%d') AS valid_until,
              CASE WHEN p.is_active <> 1 OR p.is_active IS NULL THEN 'inactive'
                   WHEN p.valid_from > CURDATE() THEN 'upcoming'
                   WHEN p.valid_until < CURDATE() THEN 'expired'
                   WHEN p.used_count IS NULL OR p.max_uses IS NULL OR p.used_count >= p.max_uses THEN 'exhausted'
                   ELSE 'active' END AS status
       FROM promo_codes p LEFT JOIN promo_banner pb ON pb.id = 1 AND pb.promo_id = p.id
       ORDER BY p.id DESC`,
    );
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[GET /api/admin/promos]", error);
    return NextResponse.json({ success: false, message: "Gagal memuat promo" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const access = await authorizeAdmin(req, "promos.manage");
  if (access.error) return access.error;
  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ success: false, message: "Data tidak valid" }, { status: 400 });
    throw error;
  }
  const promo = parsePromoInput(body);
  if (!promo) return NextResponse.json({ success: false, message: "Periksa kode, diskon 1–100%, kuota, dan periode promo." }, { status: 400 });
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO promo_codes (code, discount_pct, max_uses, used_count, valid_from, valid_until, is_active)
       VALUES (?, ?, ?, 0, ?, ?, ?)`,
      [promo.code, promo.discount_pct, promo.max_uses, promo.valid_from, promo.valid_until, promo.is_active],
    );
    return NextResponse.json({ success: true, data: { id: result.insertId }, message: "Promo berhasil ditambahkan" }, { status: 201 });
  } catch (error) {
    if (isDuplicateError(error)) return NextResponse.json({ success: false, message: "Kode promo sudah digunakan" }, { status: 409 });
    console.error("[POST /api/admin/promos]", error);
    return NextResponse.json({ success: false, message: "Gagal menambahkan promo" }, { status: 500 });
  }
}
