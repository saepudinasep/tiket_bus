import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-access";
import { query } from "@/lib/db";

export async function GET(req: NextRequest) {
  const access = await authorizeAdmin(req, ["buses.manage", "schedules.manage"]);
  if (access.error) return access.error;

  const rows = await query(
    `SELECT b.id, b.bus_class, b.total_seats, b.plate_number, b.facilities, b.is_active,
            o.name AS operator_name, o.icon AS operator_icon, o.color AS operator_color
     FROM buses b JOIN operators o ON o.id = b.operator_id
     WHERE b.is_active = 1 ORDER BY o.name, b.bus_class`
  );

  const result = (rows as Record<string, unknown>[]).map((r) => ({
    ...r,
    facilities: typeof r.facilities === "string" ? JSON.parse(r.facilities as string) : r.facilities,
  }));

  return NextResponse.json({ success: true, data: result });
}
