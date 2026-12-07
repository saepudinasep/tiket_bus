import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getAdminAccess } from "@/lib/admin-access";

export async function GET(req: NextRequest) {
  const user = getAdminFromRequest(req);
  if (!user) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

  try {
    const data = await getAdminAccess(user.id);
    if (!data) return NextResponse.json({ success: false, message: "Sesi tidak valid" }, { status: 401 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[GET /api/admin/me]", error);
    return NextResponse.json({ success: false, message: "Gagal memuat hak akses" }, { status: 500 });
  }
}
