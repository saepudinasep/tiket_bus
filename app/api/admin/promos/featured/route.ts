import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-access";
import { validPromoId } from "../validation";
import type { RowDataPacket } from "mysql2";

export async function PUT(req: NextRequest) {
  const access = await authorizeAdmin(req, "promos.manage");
  if (access.error) return access.error;
  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ success: false, message: "Data tidak valid" }, { status: 400 });
    throw error;
  }
  if (!body || typeof body !== "object" || !("promo_id" in body)) {
    return NextResponse.json({ success: false, message: "Data tidak valid" }, { status: 400 });
  }
  const promoId = body.promo_id;
  if (promoId !== null && (typeof promoId !== "number" || !validPromoId(String(promoId)))) {
    return NextResponse.json({ success: false, message: "ID promo tidak valid" }, { status: 400 });
  }
  try {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      if (promoId !== null) {
        const [rows] = await connection.execute<RowDataPacket[]>("SELECT id FROM promo_codes WHERE id = ? FOR UPDATE", [promoId]);
        if (rows.length === 0) {
          await connection.rollback();
          return NextResponse.json({ success: false, message: "Promo tidak ditemukan" }, { status: 404 });
        }
      }
      await connection.execute(
        `INSERT INTO promo_banner (id, promo_id) VALUES (1, ?)
         ON DUPLICATE KEY UPDATE promo_id = VALUES(promo_id)`,
        [promoId],
      );
      await connection.commit();
      return NextResponse.json({ success: true, message: promoId === null ? "Promo banner dihapus" : "Promo banner diperbarui" });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("[PUT /api/admin/promos/featured]", error);
    return NextResponse.json({ success: false, message: "Gagal menyimpan promo banner" }, { status: 500 });
  }
}
