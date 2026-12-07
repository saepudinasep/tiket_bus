import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import pool, { queryOne } from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-access";
import { isDuplicateError, parsePromoInput, validPromoId } from "../validation";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "promos.manage");
  if (access.error) return access.error;
  const { id } = await params;
  if (!validPromoId(id)) return NextResponse.json({ success: false, message: "ID promo tidak valid" }, { status: 400 });
  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ success: false, message: "Data tidak valid" }, { status: 400 });
    throw error;
  }
  if (!body || typeof body !== "object") return NextResponse.json({ success: false, message: "Data tidak valid" }, { status: 400 });
  const data = body as Record<string, unknown>;
  const statusOnly = Object.keys(data).length === 1 && (data.is_active === 0 || data.is_active === 1);
  const promo = statusOnly ? null : parsePromoInput(data);
  if (!statusOnly && !promo) return NextResponse.json({ success: false, message: "Periksa kode, diskon 1–100%, kuota, dan periode promo." }, { status: 400 });

  try {
    let result: ResultSetHeader;
    if (statusOnly && (data.is_active === 0 || data.is_active === 1)) {
      [result] = await pool.execute<ResultSetHeader>("UPDATE promo_codes SET is_active = ? WHERE id = ?", [data.is_active, id]);
    } else if (promo) {
      [result] = await pool.execute<ResultSetHeader>(
        `UPDATE promo_codes SET code = ?, discount_pct = ?, max_uses = ?, valid_from = ?, valid_until = ?, is_active = ?
         WHERE id = ? AND used_count <= ?`,
        [promo.code, promo.discount_pct, promo.max_uses, promo.valid_from, promo.valid_until, promo.is_active, id, promo.max_uses],
      );
    } else {
      return NextResponse.json({ success: false, message: "Data tidak valid" }, { status: 400 });
    }
    if (!result.affectedRows) {
      const existing = await queryOne<{ id: number }>("SELECT id FROM promo_codes WHERE id = ?", [id]);
      return existing
        ? NextResponse.json({ success: false, message: "Kuota tidak boleh lebih kecil dari jumlah penggunaan, atau data penggunaan tidak tersedia." }, { status: 409 })
        : NextResponse.json({ success: false, message: "Promo tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Promo berhasil diperbarui" });
  } catch (error) {
    if (isDuplicateError(error)) return NextResponse.json({ success: false, message: "Kode promo sudah digunakan" }, { status: 409 });
    console.error("[PATCH /api/admin/promos/[id]]", error);
    return NextResponse.json({ success: false, message: "Gagal memperbarui promo" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "promos.manage");
  if (access.error) return access.error;
  const { id } = await params;
  if (!validPromoId(id)) return NextResponse.json({ success: false, message: "ID promo tidak valid" }, { status: 400 });
  try {
    const [result] = await pool.execute<ResultSetHeader>("DELETE FROM promo_codes WHERE id = ? AND used_count = 0", [id]);
    if (!result.affectedRows) {
      const existing = await queryOne<{ id: number }>("SELECT id FROM promo_codes WHERE id = ?", [id]);
      return existing
        ? NextResponse.json({ success: false, message: "Promo yang sudah digunakan atau tidak memiliki data penggunaan tidak dapat dihapus. Nonaktifkan promo sebagai gantinya." }, { status: 409 })
        : NextResponse.json({ success: false, message: "Promo tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Promo berhasil dihapus" });
  } catch (error) {
    console.error("[DELETE /api/admin/promos/[id]]", error);
    return NextResponse.json({ success: false, message: "Gagal menghapus promo" }, { status: 500 });
  }
}
