"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useAdminAccess } from "../components/AdminAccessContext";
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

function fmt(n: number) { return "Rp " + Number(n).toLocaleString("id-ID"); }

const STATUS_COLOR: Record<string, { color: string; bg: string; label: string }> = {
  active:    { color: "#15803d", bg: "rgba(34,197,94,0.15)",   label: "Aktif"      },
  cancelled: { color: "#b91c1c", bg: "rgba(239,68,68,0.15)",   label: "Dibatalkan" },
  full:      { color: "#a16207", bg: "rgba(245,158,11,0.15)",  label: "Penuh"      },
};

function SchedulesContent() {
  const { confirm } = useNotifications();
  const canManage = useAdminAccess()?.permissions.includes("schedules.manage") ?? false;
  const searchParams = useSearchParams();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [revision, setRevision] = useState(0);
  const [filterDate, setFilterDate] = useState("");
  const [showForm,  setShowForm]  = useState(searchParams.get("add") === "1");
  const [editItem,  setEditItem]  = useState<Schedule | null>(null);

  // Form state
  const [buses,  setBuses]  = useState<Bus[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [form,   setForm]   = useState({ bus_id: "", route_id: "", departure_time: "", arrival_time: "", duration_text: "", price: "", depart_date: "", repeat_days: "1", status: "active" });
  const [saving, setSaving] = useState(false);
  const [msg,    setMsg]    = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const q = filterDate ? `?date=${filterDate}` : "";
    fetch(`/api/admin/schedules${q}`, { signal: controller.signal }).then(async response => {
      const j = await response.json();
      if (!response.ok || !j.success) throw new Error(j.message || "Gagal memuat jadwal");
      if (!controller.signal.aborted) setSchedules(j.data);
    }).catch(error => {
      if (!controller.signal.aborted) setMsg({ type: "error", text: error instanceof Error ? error.message : "Gagal memuat jadwal" });
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [filterDate, revision]);

  const reloadSchedules = () => { setLoading(true); setRevision(value => value + 1); };

  useEffect(() => {
    if (showForm && canManage) {
      fetch("/api/admin/buses").then(r => r.json()).then(j => j.success && setBuses(j.data));
      fetch("/api/admin/routes").then(r => r.json()).then(j => j.success && setRoutes(j.data));
    }
  }, [showForm, canManage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setMsg(null);
    try {
      const res = await fetch(editItem ? `/api/admin/schedules/${editItem.id}` : "/api/admin/schedules", {
        method: editItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editItem
          ? { departure_time: form.departure_time, arrival_time: form.arrival_time, duration_text: form.duration_text, price: Number(form.price), status: form.status }
          : { ...form, bus_id: Number(form.bus_id), route_id: Number(form.route_id), price: Number(form.price) }
        ),
      });
      const j = await res.json();
      setMsg({ type: j.success ? "success" : "error", text: j.message });
      if (j.success) { reloadSchedules(); setShowForm(false); setEditItem(null); resetForm(); }
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!await confirm("Hapus jadwal ini?", { confirmLabel: "Hapus" })) return;
    const j = await fetch(`/api/admin/schedules/${id}`, { method: "DELETE" }).then(r => r.json());
    setMsg({ type: j.success ? "success" : "error", text: j.message });
    if (j.success) reloadSchedules();
  };

  const handleChangeStatus = async (id: number, status: string) => {
    const j = await fetch(`/api/admin/schedules/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }).then(r => r.json());
    setMsg({ type: j.success ? "success" : "error", text: j.message });
    if (j.success) reloadSchedules();
  };

  const openEdit = (s: Schedule) => {
    setEditItem(s);
    setForm(f => ({ ...f, departure_time: s.departure_time, arrival_time: s.arrival_time, duration_text: s.duration_text, price: String(s.price), status: s.status }));
    setShowForm(true);
    fetch("/api/admin/buses").then(r => r.json()).then(j => j.success && setBuses(j.data));
    fetch("/api/admin/routes").then(r => r.json()).then(j => j.success && setRoutes(j.data));
  };

  const resetForm = () => setForm({ bus_id: "", route_id: "", departure_time: "", arrival_time: "", duration_text: "", price: "", depart_date: "", repeat_days: "1", status: "active" });

  const inp: React.CSSProperties = { background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.65rem 0.9rem", color: "#14223b", fontFamily: "inherit", fontSize: "0.875rem", outline: "none", width: "100%", transition: "border-color 0.2s" };

  return (
    <div style={{ padding: "2rem" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b" }}>🗓️ Jadwal Bus</h1>
          <p style={{ color: "#475569", fontSize: "0.875rem", marginTop: "0.2rem" }}>Kelola jadwal keberangkatan bus</p>
        </div>
        <div style={{ display: "flex", gap: "0.7rem", alignItems: "center" }}>
          <input type="date" value={filterDate} onChange={e => { if (e.target.value !== filterDate) { setLoading(true); setFilterDate(e.target.value); } }} style={{ ...inp, width: "auto" }} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")} />
          {filterDate && <button onClick={() => { setLoading(true); setFilterDate(""); }} style={{ background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 8, padding: "0.6rem 0.8rem", color: "#475569", cursor: "pointer", fontSize: "0.82rem", fontFamily: "inherit" }}>✕ Reset</button>}
          {canManage && <button onClick={() => { setEditItem(null); resetForm(); setShowForm(true); }}
            style={{ background: "#2563eb", border: "none", borderRadius: 10, padding: "0.65rem 1.3rem", color: "#fff", fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 700, cursor: "pointer" }}>
            ➕ Tambah Jadwal
          </button>}
        </div>
      </div>

      {/* Alert */}
      {msg && (
        <div style={{ background: msg.type === "success" ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)", border: `1px solid ${msg.type === "success" ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`, borderRadius: 12, padding: "0.8rem 1rem", marginBottom: "1rem", color: msg.type === "success" ? "#15803d" : "#b91c1c", fontSize: "0.875rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {msg.type === "success" ? "✅" : "❌"} {msg.text}
          <button onClick={() => setMsg(null)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: "1rem" }}>✕</button>
        </div>
      )}

      {/* Form tambah/edit */}
      {canManage && showForm && (
        <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 16, padding: "1.5rem", marginBottom: "1.5rem" }}>
          <div style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "1.2rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            {editItem ? `✏️ Edit Jadwal — ${editItem.operator_name} (${editItem.from_city} → ${editItem.to_city})` : "➕ Tambah Jadwal Baru"}
            <button onClick={() => { setShowForm(false); setEditItem(null); resetForm(); }} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: "1.2rem" }}>✕</button>
          </div>
          <form onSubmit={handleSubmit}>
            <div style={{ display: "grid", gridTemplateColumns: editItem ? "1fr 1fr 1fr" : "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
              {!editItem && (
                <>
                  <div>
                    <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Bus *</label>
                    <select required value={form.bus_id} onChange={e => setForm(f => ({ ...f, bus_id: e.target.value }))} style={inp} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")}>
                      <option value="">Pilih Bus...</option>
                      {buses.map(b => <option key={b.id} value={b.id}>{b.operator_icon} {b.operator_name} — {b.bus_class} ({b.total_seats} kursi) · {b.plate_number}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Rute *</label>
                    <select required value={form.route_id} onChange={e => setForm(f => ({ ...f, route_id: e.target.value }))} style={inp} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")}>
                      <option value="">Pilih Rute...</option>
                      {routes.map(r => <option key={r.id} value={r.id}>{r.from_city} → {r.to_city} ({r.distance_km} km)</option>)}
                    </select>
                  </div>
                </>
              )}
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Jam Berangkat *</label>
                <input type="time" required value={form.departure_time} onChange={e => setForm(f => ({ ...f, departure_time: e.target.value }))} style={inp} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")} />
              </div>
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Jam Tiba *</label>
                <input type="time" required value={form.arrival_time} onChange={e => setForm(f => ({ ...f, arrival_time: e.target.value }))} style={inp} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")} />
              </div>
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Durasi</label>
                <input type="text" placeholder="cth: 3j 30m" value={form.duration_text} onChange={e => setForm(f => ({ ...f, duration_text: e.target.value }))} style={inp} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")} />
              </div>
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Harga (Rp) *</label>
                <input type="number" required min="0" placeholder="150000" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} style={inp} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")} />
              </div>
              {!editItem ? (
                <>
                  <div>
                    <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Tanggal Mulai *</label>
                    <input type="date" required value={form.depart_date} min={new Date().toISOString().split("T")[0]} onChange={e => setForm(f => ({ ...f, depart_date: e.target.value }))} style={inp} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")} />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Ulangi (hari)</label>
                    <input type="number" min="1" max="30" value={form.repeat_days} onChange={e => setForm(f => ({ ...f, repeat_days: e.target.value }))} style={inp} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")} />
                    <div style={{ fontSize: "0.68rem", color: "#475569", marginTop: "0.3rem" }}>Jadwal akan dibuat untuk {form.repeat_days} hari berturut-turut</div>
                  </div>
                </>
              ) : (
                <div>
                  <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} style={inp} onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")}>
                    <option value="active">Aktif</option>
                    <option value="cancelled">Dibatalkan</option>
                    <option value="full">Penuh</option>
                  </select>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: "0.7rem" }}>
              <button type="submit" disabled={saving} style={{ background: "#2563eb", border: "none", borderRadius: 10, padding: "0.7rem 1.8rem", color: "#fff", fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1 }}>
                {saving ? "⏳ Menyimpan..." : editItem ? "💾 Simpan Perubahan" : "➕ Tambah Jadwal"}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditItem(null); resetForm(); }} style={{ background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.7rem 1.2rem", color: "#475569", fontFamily: "inherit", fontSize: "0.875rem", cursor: "pointer" }}>
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabel jadwal */}
      <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.08)", borderRadius: 16, overflow: "hidden" }}>
        <div style={{ padding: "1rem 1.5rem", borderBottom: "1px solid rgba(15,23,42,0.07)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>
            {loading ? "Memuat..." : `${schedules.length} jadwal ditemukan`}
            {filterDate && <span style={{ color: "#2563eb", marginLeft: "0.5rem" }}>· {filterDate}</span>}
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(15,23,42,0.07)" }}>
                {["Tanggal", "Bus & Rute", "Jam", "Harga", "Kursi", "Status", ...(canManage ? ["Aksi"] : [])].map(h => (
                  <th key={h} style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#475569", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schedules.map((s, i) => {
                const st = STATUS_COLOR[s.status] ?? STATUS_COLOR.active;
                const pct = s.total_seats > 0 ? Math.round((s.booked_seats / s.total_seats) * 100) : 0;
                return (
                  <tr key={s.id} style={{ borderBottom: "1px solid rgba(15,23,42,0.05)", background: i % 2 === 0 ? "transparent" : "rgba(15,23,42,0.02)" }}>
                    <td style={{ padding: "0.75rem 1rem", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                      <div style={{ fontWeight: 700 }}>{s.depart_date}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontSize: "0.82rem", fontWeight: 700 }}>{s.operator_icon} {s.operator_name}</div>
                      <div style={{ fontSize: "0.75rem", color: "#475569" }}>{s.bus_class} · {s.from_city} → {s.to_city}</div>
                      <div style={{ fontSize: "0.7rem", color: "#475569" }}>{s.plate_number}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", whiteSpace: "nowrap" }}>
                      <div style={{ fontSize: "0.9rem", fontWeight: 700 }}>{s.departure_time}</div>
                      <div style={{ fontSize: "0.75rem", color: "#475569" }}>→ {s.arrival_time}</div>
                      <div style={{ fontSize: "0.7rem", color: "#475569" }}>{s.duration_text}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "#15803d" }}>{fmt(s.price)}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontSize: "0.82rem", fontWeight: 600 }}>{s.booked_seats}/{s.total_seats}</div>
                      <div style={{ marginTop: "0.3rem", height: 4, background: "rgba(15,23,42,0.08)", borderRadius: 10, overflow: "hidden", width: 60 }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: pct > 80 ? "#b91c1c" : pct > 50 ? "#a16207" : "#15803d", borderRadius: 10 }} />
                      </div>
                      <div style={{ fontSize: "0.68rem", color: "#475569", marginTop: "0.2rem" }}>{s.total_bookings} booking</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span style={{ background: st.bg, color: st.color, borderRadius: 100, padding: "0.2rem 0.7rem", fontSize: "0.72rem", fontWeight: 700 }}>{st.label}</span>
                    </td>
                    {canManage && <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button onClick={() => openEdit(s)} style={{ background: "rgba(56,189,248,0.15)", border: "1px solid rgba(56,189,248,0.25)", borderRadius: 7, padding: "0.35rem 0.7rem", color: "#0369a1", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>✏️</button>
                        {s.status === "active" && (
                          <button onClick={() => handleChangeStatus(s.id, "cancelled")} style={{ background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.25)", borderRadius: 7, padding: "0.35rem 0.7rem", color: "#a16207", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>⏸️</button>
                        )}
                        {s.status === "cancelled" && (
                          <button onClick={() => handleChangeStatus(s.id, "active")} style={{ background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 7, padding: "0.35rem 0.7rem", color: "#15803d", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>▶️</button>
                        )}
                        <button onClick={() => handleDelete(s.id)} style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 7, padding: "0.35rem 0.7rem", color: "#b91c1c", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>🗑️</button>
                      </div>
                    </td>}
                  </tr>
                );
              })}
              {!loading && schedules.length === 0 && (
                <tr><td colSpan={canManage ? 7 : 6} style={{ padding: "3rem", textAlign: "center", color: "#475569" }}>
                  <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>🗓️</div>
                  <div>Tidak ada jadwal{filterDate ? ` untuk tanggal ${filterDate}` : ""}.</div>
                  {canManage && <button onClick={() => setShowForm(true)} style={{ marginTop: "0.8rem", background: "#2563eb", border: "none", borderRadius: 8, padding: "0.5rem 1.2rem", color: "#fff", fontFamily: "inherit", cursor: "pointer", fontWeight: 700, fontSize: "0.82rem" }}>
                    ➕ Tambah Jadwal Pertama
                  </button>}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function SchedulesPage() {
  return (
    <Suspense fallback={<div style={{ padding: "2rem", color: "#475569" }}>⏳ Memuat...</div>}>
      <SchedulesContent />
    </Suspense>
  );
}
