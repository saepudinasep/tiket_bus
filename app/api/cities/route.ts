import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  try {
    const rows = await query<{ city: string; direction: "from" | "to" }>(
      `SELECT DISTINCT from_city AS city, 'from' AS direction FROM routes
       UNION
       SELECT DISTINCT to_city AS city, 'to' AS direction FROM routes
       ORDER BY direction, city`,
    );

    return NextResponse.json({
      success: true,
      data: {
        from: rows.filter((row) => row.direction === "from").map((row) => row.city),
        to: rows.filter((row) => row.direction === "to").map((row) => row.city),
      },
    });
  } catch (error) {
    console.error("[GET /api/cities]", error);
    return NextResponse.json({ success: false, message: "Gagal memuat daftar kota" }, { status: 500 });
  }
}
