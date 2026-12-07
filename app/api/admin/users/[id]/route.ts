import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { authorizeAdmin } from "@/lib/admin-access";
import { query } from "@/lib/db";
import pool from "@/lib/db";
import { ResultSetHeader } from "mysql2";

type Params = { params: Promise<{ id: string }> };

// PATCH — update user / ganti password / toggle aktif
export async function PATCH(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "users.manage");
  if (access.error) return access.error;

  const { id } = await params;
  const body    = await req.json();

  if (body.password) {
    const hashed = await hashPassword(body.password);
    await pool.execute<ResultSetHeader>(`UPDATE admin_users SET password=? WHERE id=?`, [hashed, id]);
  }
  if (body.is_active !== undefined) {
    await pool.execute<ResultSetHeader>(`UPDATE admin_users SET is_active=? WHERE id=?`, [body.is_active ? 1 : 0, id]);
  }
  if (body.role) {
    await pool.execute<ResultSetHeader>(`UPDATE admin_users SET role=? WHERE id=?`, [body.role, id]);
  }

  return NextResponse.json({ success: true, message: "User diperbarui" });
}

// DELETE — hapus user
export async function DELETE(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "users.manage");
  if (access.error) return access.error;
  const { id } = await params;
  if (Number(id) === access.user.id) {
    return NextResponse.json({ success: false, message: "Tidak bisa menghapus akun sendiri" }, { status: 400 });
  }
  await query(`DELETE FROM admin_users WHERE id=?`, [id]);
  return NextResponse.json({ success: true, message: "User dihapus" });
}
