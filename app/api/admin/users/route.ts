import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { authorizeAdmin } from "@/lib/admin-access";
import { query } from "@/lib/db";
import pool from "@/lib/db";
import { ResultSetHeader } from "mysql2";

// GET — list semua user (hanya superadmin)
export async function GET(req: NextRequest) {
  const access = await authorizeAdmin(req, "users.manage");
  if (access.error) return access.error;
  const rows = await query(
    `SELECT id, name, email, role, is_active, last_login, created_at FROM admin_users ORDER BY created_at DESC`
  );
  return NextResponse.json({ success: true, data: rows });
}

// POST — tambah user baru (hanya superadmin)
export async function POST(req: NextRequest) {
  const access = await authorizeAdmin(req, "users.manage");
  if (access.error) return access.error;
  const { name, email, password, role } = await req.json();
  if (!name || !email || !password || !role) {
    return NextResponse.json({ success: false, message: "Semua field wajib diisi" }, { status: 400 });
  }

  const existing = await query(`SELECT id FROM admin_users WHERE email=? LIMIT 1`, [email]);
  if (existing.length > 0) {
    return NextResponse.json({ success: false, message: "Email sudah terdaftar" }, { status: 409 });
  }

  const hashed = await hashPassword(password);
  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT INTO admin_users (name, email, password, role) VALUES (?,?,?,?)`,
    [name, email, hashed, role]
  );

  return NextResponse.json({ success: true, data: { id: res.insertId }, message: "User berhasil ditambahkan" }, { status: 201 });
}
