import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "./db";
import { getAdminFromRequest } from "./auth";
import { PERMISSIONS, type Permission } from "./permissions";

export interface AdminAccess {
  id: number;
  name: string;
  email: string;
  role: "superadmin" | "admin" | "petugas";
  permissions: Permission[];
}

export async function getAdminAccess(id: number): Promise<AdminAccess | null> {
  const user = await queryOne<Omit<AdminAccess, "permissions"> & { is_active: number }>(
    "SELECT id, name, email, role, is_active FROM admin_users WHERE id = ?", [id],
  );
  if (!user || user.is_active !== 1 || !["superadmin", "admin", "petugas"].includes(user.role)) return null;
  const permissions = user.role === "superadmin"
    ? PERMISSIONS.map((item) => item.key)
    : (await query<{ permission: Permission }>(
        "SELECT permission FROM role_permissions WHERE role = ? AND allowed = 1", [user.role],
      )).map((row) => row.permission).filter((key) => PERMISSIONS.some((item) => item.key === key));
  return { id: user.id, name: user.name, email: user.email, role: user.role, permissions };
}

export async function authorizeAdmin(req: NextRequest, permission: Permission | Permission[]) {
  const token = getAdminFromRequest(req);
  if (!token) return { error: NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 }) };
  const user = await getAdminAccess(token.id);
  if (!user) return { error: NextResponse.json({ success: false, message: "Sesi tidak valid" }, { status: 401 }) };
  const required = Array.isArray(permission) ? permission : [permission];
  if (!required.some((key) => user.permissions.includes(key))) {
    return { error: NextResponse.json({ success: false, message: "Akses ditolak" }, { status: 403 }) };
  }
  return { user };
}
