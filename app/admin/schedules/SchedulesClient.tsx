"use client";
import { useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useNotifications } from "@/app/components/ui/Notifications";

interface Schedule {
  id: number; depart_date: string; departure_time: string; arrival_time: string;
  duration_text: string; price: number; status: string;
  operator_name: string; operator_icon: string; bus_class: string;
  total_seats: number; plate_number: string;
  from_city: string; to_city: string;
  booked_seats: number; total_bookings: number;
}
interface Bus { id: number; operator_name: string; operator_icon: string; bus_class: string; total_seats: number; plate_number: string; }
interface Route { id: number; from_city: string; to_city: string; distance_km: number; }

interface Props {
  schedules: Schedule[];
  buses: Bus[];
  routes: Route[];
  filterDate: string;
  openForm: boolean;
}

function fmt(n: number) { return "Rp " + Number(n).toLocaleString("id-ID"); }

const STATUS_COLOR: Record<string, { color: string; bg: string; border: string; label: string }> = {
  active:    { color: "#15803d", bg: "rgba(34,197,94,0.15)",  border: "rgba(34,197,94,0.3)",  label: "Aktif"      },
  cancelled: { color: "#b91c1c", bg: "rgba(239,68,68,0.15)",  border: "rgba(239,68,68,0.3)",  label: "Dibatalkan" },
  full:      { color: "#a16207", bg: "rgba(245,158,11,0.15)", border: "rgba(245,158,11,0.3)", label: "Penuh"      },
};

const EMPTY_FORM = { bus_id: "", route_id: "", departure_time: "", arrival_time: "", duration_text: "", price: "", depart_date: "", repeat_days: "1", status: "active" };

export default function SchedulesClient({ schedules: initial, buses, routes, filterDate, openForm }: Props) {
  const { confirm } = useNotifications();
  const router   = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [schedules, setSchedules] = useState(initial);
  const [showForm, setShowForm]   = useState(openForm);
  const [editItem, setEditItem]   = useState<Schedule | null>(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [msg, setMsg]             = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleting, setDeleting]   = useState<number | null>(null);

  const inp: React.CSSProperties = { background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.65rem 0.9rem", color: "#14223b", fontFamily: "inherit", fontSize: "0.875rem", outline: "none", width: "100%", transition: "border-color 0.2s" };

  const filterByDate = (date: string) => {
    const sp = new URLSearchParams(date ? { date } : {});
    startTransition(() => router.push(`${pathname}?${sp}`));
  };

  const openEdit = (s: Schedule) => {
    setEditItem(s);
    setForm({ bus_id: "", route_id: "", departure_time: s.departure_time, arrival_time: s.arrival_time, duration_text: s.duration_text, price: String(s.price), depart_date: s.depart_date, repeat_days: "1", status: s.status });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setMsg(null);
    const url    = editItem ? `/api/admin/schedules/${editItem.id}` : "/api/admin/schedules";
    const method = editItem ? "PATCH" : "POST";
    const res    = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const json   = await res.json();
    setMsg({ type: json.success ? "success" : "error", text: json.message });
    if (json.success) {
      startTransition(() => router.refresh()); // refresh Server Component data
      setShowForm(false); setEditItem(null); setForm(EMPTY_FORM);
    }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    if (!await confirm("Hapus jadwal ini?", { confirmLabel: "Hapus" })) return;
    setDeleting(id);
    const res  = await fetch(`/api/admin/schedules/${id}`, { method: "DELETE" });
    const json = await res.json();
    setMsg({ type: json.success ? "success" : "error", text: json.message });
    if (json.success) {
      setSchedules(prev => prev.filter(s => s.id !== id));
    }
    setDeleting(null);
  };

  const handleStatusChange = async (id: number, status: string) => {
    const res  = await fetch(`/api/admin/schedules/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    const json = await res.json();
    if (json.success) setSchedules(prev => prev.map(s => s.id === id ? { ...s, status } : s));
    setMsg({ type: json.success ? "success" : "error", text: json.message });
  };

  return (
    <div style={{ padding: "2rem", opacity: isPending ? 0.7 : 1, transition: "opacity 0.2s" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b" }}>🗓️ Jadwal Bus</h1>
          <p style={{ color: "#475569", fontSize: "0.875rem" }}>{schedules.length} jadwal ditemukan {filterDate ? `untuk ${filterDate}` : ""}</p>
        </div>
        <div style={{ display: "flex", gap: "0.7rem", alignItems: "center" }}>
          <input type="date" value={filterDate} onChange={e => filterByDate(e.target.value)} style={{ ...inp, width: "auto" }} />
          {filterDate && <button onClick={() => filterByDate("")} style={{ background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 8, padding: "0.55rem 0.8rem", color: "#475569", fontFamily: "inherit", fontSize: "0.8rem", cursor: "pointer" }}>✕ Reset</button>}
          <button onClick={() => { setShowForm(!showForm); setEditItem(null); setForm(EMPTY_FORM); }} style={{ background: showForm ? "rgba(15,23,42,0.07)" : "#2563eb", border: "none", borderRadius: 10, padding: "0.65rem 1.3rem", color: showForm ? "#14223b" : "#fff", fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 700, cursor: "pointer" }}>
            {showForm ? "✕ Tutup" : "➕ Tambah Jadwal"}
          </button>
        </div>
      </div>

      {/* Message */}
      {msg && (
        <div style={{ background: msg.type === "success" ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)", border: `1px solid ${msg.type === "success" ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`, borderRadius: 12, padding: "0.8rem 1rem", marginBottom: "1rem", color: msg.type === "success" ? "#15803d" : "#b91c1c", fontSize: "0.875rem", display: "flex", justifyContent: "space-between" }}>
          {msg.type === "success" ? "✅" : "❌"} {msg.text}
          <button onClick={() => setMsg(null)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer" }}>✕</button>
        </div>
      )}

      {/* Form tambah/edit jadwal */}
      {showForm && (
        <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 16, padding: "1.5rem", marginBottom: "1.5rem" }}>
          <div style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "1.2rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            {editItem ? "✏️ Edit Jadwal" : "➕ Tambah Jadwal Baru"}
            {editItem && <span style={{ fontSize: "0.78rem", color: "#475569", fontWeight: 400 }}>ID: {editItem.id} · {editItem.operator_name} {editItem.from_city}→{editItem.to_city}</span>}
          </div>
          <form onSubmit={handleSave}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
              {!editItem && (
                <>
                  <div>
                    <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Armada Bus *</label>
                    <select required value={form.bus_id} onChange={e => setForm(f => ({ ...f, bus_id: e.target.value }))} style={inp}
                      onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")}>
                      <option value="">Pilih bus...</option>
                      {buses.map(b => <option key={b.id} value={b.id}>{b.operator_icon} {b.operator_name} — {b.bus_class} ({b.plate_number}) · {b.total_seats} kursi</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Rute *</label>
                    <select required value={form.route_id} onChange={e => setForm(f => ({ ...f, route_id: e.target.value }))} style={inp}
                      onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")}>
                      <option value="">Pilih rute...</option>
                      {routes.map(r => <option key={r.id} value={r.id}>{r.from_city} → {r.to_city} ({r.distance_km} km)</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Ulangi (hari)</label>
                    <select value={form.repeat_days} onChange={e => setForm(f => ({ ...f, repeat_days: e.target.value }))} style={inp}>
                      {[1,3,7,14,30].map(d => <option key={d} value={d}>Buat {d} hari ke depan</option>)}
                    </select>
                  </div>
                </>
              )}
              {[
                ["Tanggal Berangkat", "depart_date", "date"],
                ["Jam Berangkat",     "departure_time", "time"],
                ["Jam Tiba",          "arrival_time",   "time"],
                ["Durasi (cth: 3j 30m)", "duration_text", "text"],
                ["Harga (Rp)",        "price",         "number"],
              ].map(([lbl, key, type]) => (
                <div key={key}>
                  <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>{lbl} *</label>
                  <input type={type} required placeholder={lbl} value={form[key as keyof typeof form]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} style={inp} min={type === "number" ? "0" : undefined}
                    onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Status</label>
                <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} style={inp}>
                  <option value="active">Aktif</option>
                  <option value="cancelled">Dibatalkan</option>
                  <option value="full">Penuh</option>
                </select>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.7rem" }}>
              <button type="submit" disabled={saving} style={{ background: "#2563eb", border: "none", borderRadius: 10, padding: "0.7rem 1.8rem", color: "#fff", fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1 }}>
                {saving ? "⏳ Menyimpan..." : editItem ? "💾 Simpan Perubahan" : "➕ Tambah Jadwal"}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditItem(null); setForm(EMPTY_FORM); }} style={{ background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.7rem 1.2rem", color: "#475569", fontFamily: "inherit", fontSize: "0.875rem", cursor: "pointer" }}>
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.08)", borderRadius: 16, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
            <thead>
              <tr style={{ background: "rgba(15,23,42,0.05)", borderBottom: "1px solid rgba(15,23,42,0.08)" }}>
                {["Bus & Kelas", "Rute", "Tanggal", "Waktu", "Kursi", "Harga", "Status", "Aksi"].map(h => (
                  <th key={h} style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#475569", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schedules.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: "3rem", textAlign: "center", color: "#475569" }}>Tidak ada jadwal{filterDate ? ` untuk tanggal ${filterDate}` : ""}. Tambah jadwal baru di atas.</td></tr>
              ) : schedules.map((s, i) => {
                const st = STATUS_COLOR[s.status] ?? STATUS_COLOR.active;
                const occupancy = Math.round((s.booked_seats / s.total_seats) * 100);
                return (
                  <tr key={s.id} style={{ borderBottom: "1px solid rgba(15,23,42,0.05)", background: i % 2 === 0 ? "transparent" : "rgba(15,23,42,0.02)" }}>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span style={{ fontSize: "1.1rem" }}>{s.operator_icon}</span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "0.875rem" }}>{s.operator_name}</div>
                          <div style={{ fontSize: "0.72rem", color: "#475569" }}>{s.bus_class} · {s.plate_number}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", fontSize: "0.875rem" }}>
                      <div style={{ fontWeight: 600 }}>{s.from_city} → {s.to_city}</div>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                      <div style={{ fontWeight: 600 }}>{s.depart_date}</div>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                      <div>{s.departure_time} → {s.arrival_time}</div>
                      <div style={{ color: "#475569", fontSize: "0.72rem" }}>{s.duration_text}</div>
                    </td>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <div style={{ fontSize: "0.8rem", fontWeight: 600, marginBottom: "0.3rem" }}>{s.booked_seats}/{s.total_seats}</div>
                      <div style={{ height: 5, background: "rgba(15,23,42,0.08)", borderRadius: 10, overflow: "hidden", width: 70 }}>
                        <div style={{ height: "100%", width: `${occupancy}%`, background: occupancy > 80 ? "#b91c1c" : occupancy > 50 ? "#a16207" : "#15803d", borderRadius: 10 }} />
                      </div>
                      <div style={{ fontSize: "0.65rem", color: "#475569", marginTop: 2 }}>{occupancy}% terisi</div>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", fontWeight: 700, color: "#15803d", fontSize: "0.875rem", whiteSpace: "nowrap" }}>
                      {fmt(s.price)}
                    </td>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <select value={s.status} onChange={e => handleStatusChange(s.id, e.target.value)} style={{ background: st.bg, border: `1px solid ${st.border}`, borderRadius: 8, padding: "0.25rem 0.5rem", color: st.color, fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, cursor: "pointer", outline: "none" }}>
                        <option value="active">Aktif</option>
                        <option value="cancelled">Dibatalkan</option>
                        <option value="full">Penuh</option>
                      </select>
                    </td>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button onClick={() => openEdit(s)} style={{ background: "rgba(56,189,248,0.15)", border: "1px solid rgba(56,189,248,0.3)", borderRadius: 7, padding: "0.3rem 0.65rem", color: "#0369a1", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>✏️</button>
                        <button onClick={() => handleDelete(s.id)} disabled={deleting === s.id} style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 7, padding: "0.3rem 0.65rem", color: "#b91c1c", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: deleting === s.id ? "not-allowed" : "pointer", opacity: deleting === s.id ? 0.5 : 1 }}>
                          {deleting === s.id ? "⏳" : "🗑️"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
