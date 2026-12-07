import { NextRequest, NextResponse } from "next/server";
import pool, { query } from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-access";
import { EDITABLE_PERMISSIONS, type EditableRole, type Permission } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  const access = await authorizeAdmin(req, "permissions.manage");
  if (access.error) return access.error;
  try {
    const rows = await query<{ role: EditableRole; permission: Permission; allowed: number }>(
      "SELECT role, permission, allowed FROM role_permissions WHERE role IN ('admin', 'petugas')",
    );
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error("[GET /api/admin/permissions]", error);
    return NextResponse.json({ success: false, message: "Gagal memuat permission. Pastikan tabel role_permissions sudah dibuat." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const access = await authorizeAdmin(req, "permissions.manage");
  if (access.error) return access.error;
  let body: unknown;
  try {
    body = await req.json();
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ success: false, message: "Data tidak valid" }, { status: 400 });
    throw error;
  }
  if (!body || typeof body !== "object") return NextResponse.json({ success: false, message: "Data tidak valid" }, { status: 400 });
  const data = body as Record<string, unknown>;
  if ((data.role !== "admin" && data.role !== "petugas") || !Array.isArray(data.permissions) ||
      data.permissions.some((key) => typeof key !== "string" || !EDITABLE_PERMISSIONS.some((item) => item.key === key)) ||
      new Set(data.permissions).size !== data.permissions.length) {
    return NextResponse.json({ success: false, message: "Role atau permission tidak valid" }, { status: 400 });
  }
  const permissions: string[] = data.permissions;
  if ((permissions.includes("schedules.manage") && !permissions.includes("schedules.view")) ||
      (permissions.includes("bookings.manage") && !permissions.includes("bookings.view")) ||
      (permissions.includes("dashboard.revenue") && !permissions.includes("dashboard.view"))) {
    return NextResponse.json({ success: false, message: "Hak kelola dan pendapatan memerlukan akses halaman masing-masing." }, { status: 400 });
  }
  try {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      for (const item of EDITABLE_PERMISSIONS) {
        await connection.execute(
          `INSERT INTO role_permissions (role, permission, allowed) VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE allowed = VALUES(allowed)`,
          [data.role, item.key, permissions.includes(item.key) ? 1 : 0],
        );
      }
      await connection.commit();
      return NextResponse.json({ success: true, message: "Permission berhasil diperbarui" });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("[PUT /api/admin/permissions]", error);
    return NextResponse.json({ success: false, message: "Gagal menyimpan permission" }, { status: 500 });
  }
}
