import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-access";
import { query, queryOne } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

// GET — detail satu bus
export async function GET(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "buses.manage");
  if (access.error) return access.error;

  const { id } = await params;
  const bus = await queryOne(
    `SELECT b.*, o.name AS operator_name, o.icon AS operator_icon
     FROM buses b JOIN operators o ON o.id = b.operator_id WHERE b.id = ?`, [id]
  );
  if (!bus) return NextResponse.json({ success: false, message: "Bus tidak ditemukan" }, { status: 404 });
  return NextResponse.json({ success: true, data: bus });
}

// PATCH — update bus
export async function PATCH(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "buses.manage");
  if (access.error) return access.error;

  try {
    const { id }  = await params;
    const body    = await req.json();
    const { operator_id, bus_class, total_seats, plate_number, facilities, is_active } = body;

    // Validasi bus ada
    const existing = await queryOne<{ id: number; plate_number: string }>(
      "SELECT id, plate_number FROM buses WHERE id = ?", [id]
    );
    if (!existing) return NextResponse.json({ success: false, message: "Bus tidak ditemukan" }, { status: 404 });

    // Cek plat duplikat (kecuali dirinya sendiri)
    if (plate_number && plate_number.toUpperCase() !== existing.plate_number) {
      const dup = await query("SELECT id FROM buses WHERE plate_number = ? AND id != ?", [plate_number.toUpperCase(), id]);
      if ((dup as unknown[]).length > 0) {
        return NextResponse.json({ success: false, message: `Plat nomor ${plate_number.toUpperCase()} sudah dipakai bus lain` }, { status: 409 });
      }
    }

    const updates: string[] = [];
    const values:  unknown[] = [];

    if (operator_id   !== undefined) { updates.push("operator_id = ?");   values.push(operator_id); }
    if (bus_class     !== undefined) { updates.push("bus_class = ?");      values.push(bus_class); }
    if (total_seats   !== undefined) { updates.push("total_seats = ?");    values.push(total_seats); }
    if (plate_number  !== undefined) { updates.push("plate_number = ?");   values.push(plate_number.toUpperCase()); }
    if (is_active     !== undefined) { updates.push("is_active = ?");      values.push(is_active); }
    if (facilities    !== undefined) {
      const fArr = Array.isArray(facilities)
        ? facilities
        : String(facilities).split(",").map((f: string) => f.trim()).filter(Boolean);
      updates.push("facilities = ?");
      values.push(JSON.stringify(fArr));
    }

    if (updates.length === 0) {
      return NextResponse.json({ success: false, message: "Tidak ada data yang diubah" }, { status: 400 });
    }

    values.push(id);
    await query(`UPDATE buses SET ${updates.join(", ")} WHERE id = ?`, values);

    return NextResponse.json({ success: true, message: "Bus berhasil diperbarui" });
  } catch (err) {
    console.error("[PATCH /api/admin/buses/[id]]", err);
    return NextResponse.json({ success: false, message: "Gagal memperbarui bus" }, { status: 500 });
  }
}

// DELETE — hapus bus (hanya jika tidak ada jadwal aktif)
export async function DELETE(req: NextRequest, { params }: Params) {
  const access = await authorizeAdmin(req, "buses.manage");
  if (access.error) return access.error;

  try {
    const { id } = await params;

    // Cek ada jadwal yang masih aktif/akan datang
    const activeSchedules = await query(
      `SELECT COUNT(*) AS cnt FROM schedules
       WHERE bus_id = ? AND depart_date >= CURDATE() AND status = 'active'`,
      [id]
    );
    const cnt = Number((activeSchedules[0] as Record<string, unknown>)?.cnt ?? 0);
    if (cnt > 0) {
      return NextResponse.json({
        success: false,
        message: `Tidak bisa dihapus — bus masih punya ${cnt} jadwal aktif ke depan. Nonaktifkan dulu atau hapus jadwalnya.`,
      }, { status: 409 });
    }

    // Soft delete (set is_active = 0) agar data histori tetap utuh
    await query("UPDATE buses SET is_active = 0 WHERE id = ?", [id]);

    return NextResponse.json({ success: true, message: "Bus berhasil dinonaktifkan" });
  } catch (err) {
    console.error("[DELETE /api/admin/buses/[id]]", err);
    return NextResponse.json({ success: false, message: "Gagal menghapus bus" }, { status: 500 });
  }
}
