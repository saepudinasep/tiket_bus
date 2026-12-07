import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-access";
import { query } from "@/lib/db";
import pool from "@/lib/db";
import { ResultSetHeader } from "mysql2";

export async function GET(req: NextRequest) {
  const access = await authorizeAdmin(req, "buses.manage");
  if (access.error) return access.error;
  const rows = await query("SELECT * FROM operators ORDER BY name");
  return NextResponse.json({ success: true, data: rows });
}

export async function POST(req: NextRequest) {
  const access = await authorizeAdmin(req, "buses.manage");
  if (access.error) return access.error;
  const { name, icon, color, bg_color } = await req.json();
  if (!name) return NextResponse.json({ success: false, message: "Nama operator wajib diisi" }, { status: 400 });
  const [r] = await pool.execute<ResultSetHeader>(
    "INSERT INTO operators (name, icon, color, bg_color) VALUES (?,?,?,?)",
    [name, icon || "🚌", color || "#f97316", bg_color || "rgba(249,115,22,0.15)"]
  );
  return NextResponse.json({ success: true, data: { id: r.insertId }, message: "Operator ditambahkan" }, { status: 201 });
}
