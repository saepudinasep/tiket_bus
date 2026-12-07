import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-access";
import pool, { query } from "@/lib/db";
import type { ResultSetHeader } from "mysql2";
import { parseRouteInput } from "./validation";

export async function GET(req: NextRequest) {
  const access = await authorizeAdmin(req, ["routes.manage", "schedules.manage"]);
  if (access.error) return access.error;

  const rows = await query(`SELECT id, from_city, to_city, distance_km FROM routes ORDER BY from_city, to_city`);
  return NextResponse.json({ success: true, data: rows });
}

export async function POST(req: NextRequest) {
  const access = await authorizeAdmin(req, "routes.manage");
  if (access.error) return access.error;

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
      "INSERT INTO routes (from_city, to_city, distance_km) VALUES (?, ?, ?)",
      [route.from_city, route.to_city, route.distance_km],
    );
    return NextResponse.json({ success: true, data: { id: result.insertId, ...route }, message: "Rute berhasil ditambahkan" }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/admin/routes]", error);
    return NextResponse.json({ success: false, message: "Gagal menambahkan rute" }, { status: 500 });
  }
}
