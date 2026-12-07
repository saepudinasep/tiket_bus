import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-access";
import { parseRouteInput } from "../validation";

type Params = { params: Promise<{ id: string }> };

function validId(id: string) {
  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) <= 2147483647;
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "routes.manage");
  if (access.error) return access.error;
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ success: false, message: "ID rute tidak valid" }, { status: 400 });

  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ success: false, message: "Data tidak valid" }, { status: 400 });
    throw error;
  }
  const route = parseRouteInput(body);
  if (!route) return NextResponse.json({ success: false, message: "Kota asal dan tujuan harus berbeda; jarak harus berupa bilangan bulat positif." }, { status: 400 });

  try {
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE routes SET from_city = ?, to_city = ?, distance_km = ? WHERE id = ?",
      [route.from_city, route.to_city, route.distance_km, id],
    );
    if (!result.affectedRows) return NextResponse.json({ success: false, message: "Rute tidak ditemukan" }, { status: 404 });
    return NextResponse.json({ success: true, data: { id: Number(id), ...route }, message: "Rute berhasil diperbarui" });
  } catch (error) {
    console.error("[PATCH /api/admin/routes/[id]]", error);
    return NextResponse.json({ success: false, message: "Gagal memperbarui rute" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "routes.manage");
  if (access.error) return access.error;
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ success: false, message: "ID rute tidak valid" }, { status: 400 });

  try {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [existing] = await connection.execute<RowDataPacket[]>(
        "SELECT id FROM routes WHERE id = ? FOR UPDATE", [id],
      );
      if (!existing.length) {
        await connection.rollback();
        return NextResponse.json({ success: false, message: "Rute tidak ditemukan" }, { status: 404 });
      }
      const [schedules] = await connection.execute<RowDataPacket[]>(
        "SELECT id FROM schedules WHERE route_id = ? LIMIT 1", [id],
      );
      if (schedules.length) {
        await connection.rollback();
        return NextResponse.json({ success: false, message: "Rute tidak dapat dihapus karena masih memiliki jadwal terkait." }, { status: 409 });
      }
      await connection.execute("DELETE FROM routes WHERE id = ?", [id]);
      await connection.commit();
      return NextResponse.json({ success: true, message: "Rute berhasil dihapus" });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("[DELETE /api/admin/routes/[id]]", error);
    return NextResponse.json({ success: false, message: "Gagal menghapus rute" }, { status: 500 });
  }
}
