"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useNotifications } from "@/app/components/ui/Notifications";

interface Bus {
  id: number; operator_id: number; bus_class: string; total_seats: number;
  plate_number: string; facilities: string[]; is_active: number; created_at: string;
  operator_name: string; operator_icon: string; operator_color: string; operator_bg: string;
  total_schedules: number; total_bookings: number;
}
interface Operator { id: number; name: string; icon: string; color: string; bg_color: string; }
interface Props { initialBuses: Bus[]; operators: Operator[]; }

const BUS_CLASSES = ["Ekonomi", "Ekonomi AC", "Eksekutif", "VIP", "VIP Sleeper"];
const FACILITY_OPTIONS = ["AC", "WiFi", "Toilet", "Reclining Seat", "Sleeping Bed", "Makan", "Snack", "Selimut", "Bantal", "Kursi Tegak", "USB Charger", "TV"];

const EMPTY_FORM = { operator_id: "", bus_class: "Eksekutif", total_seats: "32", plate_number: "", facilities: [] as string[], is_active: 1 };

function fmt(n: number) { return n.toLocaleString("id-ID"); }

export default function BusesClient({ initialBuses, operators }: Props) {
  const { confirm } = useNotifications();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [buses,    setBuses]    = useState(initialBuses);
  const [showForm, setShowForm] = useState(false);
  const [editBus,  setEditBus]  = useState<Bus | null>(null);
  const [form,     setForm]     = useState(EMPTY_FORM);
  const [saving,   setSaving]   = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [msg,      setMsg]      = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [filterActive, setFilterActive] = useState<"all" | "1" | "0">("all");
  const [search,   setSearch]   = useState("");

  const inp: React.CSSProperties = { background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.65rem 0.9rem", color: "#14223b", fontFamily: "inherit", fontSize: "0.875rem", outline: "none", width: "100%", transition: "border-color 0.2s" };
  const focus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => (e.target.style.borderColor = "rgba(37,99,235,0.5)");
  const blur  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => (e.target.style.borderColor = "rgba(15,23,42,0.1)");

  const openAdd = () => { setEditBus(null); setForm(EMPTY_FORM); setShowForm(true); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const openEdit = (b: Bus) => {
    setEditBus(b);
    setForm({ operator_id: String(b.operator_id), bus_class: b.bus_class, total_seats: String(b.total_seats), plate_number: b.plate_number, facilities: Array.isArray(b.facilities) ? b.facilities : [], is_active: b.is_active });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleFacility = (f: string) => {
    setForm(prev => ({
      ...prev,
      facilities: prev.facilities.includes(f)
        ? prev.facilities.filter(x => x !== f)
        : [...prev.facilities, f],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setMsg(null);
    const url    = editBus ? `/api/admin/buses/${editBus.id}` : "/api/admin/buses";
    const method = editBus ? "PATCH" : "POST";
    const res    = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const json   = await res.json();
    setMsg({ type: json.success ? "success" : "error", text: json.message });
    if (json.success) {
      startTransition(() => router.refresh());
      setShowForm(false); setEditBus(null); setForm(EMPTY_FORM);
    }
    setSaving(false);
  };

  const handleDelete = async (b: Bus) => {
    if (!await confirm(`Nonaktifkan bus ${b.plate_number}?\n\nData histori dan jadwal lampau tetap tersimpan.`, { confirmLabel: "Nonaktifkan" })) return;
    setDeleting(b.id);
    const res  = await fetch(`/api/admin/buses/${b.id}`, { method: "DELETE" });
    const json = await res.json();
    setMsg({ type: json.success ? "success" : "error", text: json.message });
    if (json.success) setBuses(prev => prev.map(x => x.id === b.id ? { ...x, is_active: 0 } : x));
    setDeleting(null);
  };

  const handleReactivate = async (b: Bus) => {
    const res  = await fetch(`/api/admin/buses/${b.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: 1 }) });
    const json = await res.json();
    setMsg({ type: json.success ? "success" : "error", text: json.message });
    if (json.success) setBuses(prev => prev.map(x => x.id === b.id ? { ...x, is_active: 1 } : x));
  };

  const filtered = buses.filter(b => {
    const matchStatus = filterActive === "all" || String(b.is_active) === filterActive;
    const matchSearch = !search || b.plate_number.toLowerCase().includes(search.toLowerCase()) || b.operator_name.toLowerCase().includes(search.toLowerCase()) || b.bus_class.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const totalActive   = buses.filter(b => b.is_active).length;
  const totalInactive = buses.filter(b => !b.is_active).length;

  return (
    <div style={{ padding: "2rem" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b", marginBottom: "0.3rem" }}>🚌 Kelola Armada Bus</h1>
          <div style={{ display: "flex", gap: "1rem", fontSize: "0.82rem", color: "#475569" }}>
            <span>Total: <b style={{ color: "#14223b" }}>{buses.length}</b> bus</span>
            <span>Aktif: <b style={{ color: "#15803d" }}>{totalActive}</b></span>
            {totalInactive > 0 && <span>Nonaktif: <b style={{ color: "#475569" }}>{totalInactive}</b></span>}
          </div>
        </div>
        <button onClick={openAdd} style={{ background: "#2563eb", border: "none", borderRadius: 10, padding: "0.65rem 1.4rem", color: "#fff", fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.4rem" }}>
          ➕ Tambah Bus
        </button>
      </div>

      {/* Message */}
      {msg && (
        <div style={{ background: msg.type === "success" ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)", border: `1px solid ${msg.type === "success" ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`, borderRadius: 12, padding: "0.8rem 1rem", marginBottom: "1.2rem", color: msg.type === "success" ? "#15803d" : "#b91c1c", fontSize: "0.875rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{msg.type === "success" ? "✅" : "❌"} {msg.text}</span>
          <button onClick={() => setMsg(null)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: "1rem" }}>✕</button>
        </div>
      )}

      {/* Form Tambah / Edit */}
      {showForm && (
        <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(37,99,235,0.2)", borderRadius: 20, padding: "1.8rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.4rem" }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: "1.05rem" }}>{editBus ? "✏️ Edit Bus" : "➕ Tambah Bus Baru"}</div>
              {editBus && <div style={{ fontSize: "0.78rem", color: "#475569", marginTop: 2 }}>{editBus.operator_name} · {editBus.plate_number}</div>}
            </div>
            <button onClick={() => { setShowForm(false); setEditBus(null); }} style={{ background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 8, padding: "0.4rem 0.8rem", color: "#475569", fontFamily: "inherit", cursor: "pointer", fontSize: "0.82rem" }}>✕ Tutup</button>
          </div>

          <form onSubmit={handleSave}>
            {/* Row 1: Operator, Kelas, Total Kursi, Plat */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.35rem" }}>Operator *</label>
                <select required value={form.operator_id} onChange={e => setForm(f => ({ ...f, operator_id: e.target.value }))} style={inp} onFocus={focus} onBlur={blur}>
                  <option value="">Pilih operator...</option>
                  {operators.map(o => (
                    <option key={o.id} value={o.id}>{o.icon} {o.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.35rem" }}>Kelas Bus *</label>
                <select required value={form.bus_class} onChange={e => setForm(f => ({ ...f, bus_class: e.target.value }))} style={inp} onFocus={focus} onBlur={blur}>
                  {BUS_CLASSES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.35rem" }}>Jumlah Kursi *</label>
                <input type="number" required min="10" max="60" value={form.total_seats} onChange={e => setForm(f => ({ ...f, total_seats: e.target.value }))} style={inp} onFocus={focus} onBlur={blur} />
              </div>
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.35rem" }}>Plat Nomor *</label>
                <input type="text" required placeholder="B 1234 XX" value={form.plate_number} onChange={e => setForm(f => ({ ...f, plate_number: e.target.value.toUpperCase() }))} style={inp} onFocus={focus} onBlur={blur} />
              </div>
            </div>

            {/* Fasilitas */}
            <div style={{ marginBottom: "1.2rem" }}>
              <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.5rem" }}>Fasilitas</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {FACILITY_OPTIONS.map(f => {
                  const active = form.facilities.includes(f);
                  return (
                    <button key={f} type="button" onClick={() => toggleFacility(f)} style={{
                      padding: "0.35rem 0.8rem", borderRadius: 100,
                      background: active ? "rgba(37,99,235,0.2)" : "rgba(15,23,42,0.06)",
                      border: `1px solid ${active ? "rgba(37,99,235,0.5)" : "rgba(15,23,42,0.1)"}`,
                      color: active ? "#1d4ed8" : "#475569", fontFamily: "inherit", fontSize: "0.78rem",
                      fontWeight: active ? 700 : 400, cursor: "pointer", transition: "all 0.15s",
                    }}>
                      {active ? "✓ " : ""}{f}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Status (hanya edit) */}
            {editBus && (
              <div style={{ marginBottom: "1.2rem" }}>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.35rem" }}>Status</label>
                <div style={{ display: "flex", gap: "0.7rem" }}>
                  {[["1", "✓ Aktif", "#15803d"], ["0", "✕ Nonaktif", "#475569"]].map(([val, lbl, color]) => (
                    <label key={val} style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", padding: "0.5rem 1rem", background: String(form.is_active) === val ? `${color}22` : "rgba(15,23,42,0.04)", border: `1px solid ${String(form.is_active) === val ? color : "rgba(15,23,42,0.1)"}`, borderRadius: 10, color: String(form.is_active) === val ? color : "#475569", fontSize: "0.82rem", fontWeight: 600 }}>
                      <input type="radio" name="is_active" value={val} checked={String(form.is_active) === val} onChange={() => setForm(f => ({ ...f, is_active: Number(val) }))} style={{ display: "none" }} />
                      {lbl}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Preview fasilitas terpilih */}
            {form.facilities.length > 0 && (
              <div style={{ background: "rgba(37,99,235,0.06)", border: "1px solid rgba(37,99,235,0.15)", borderRadius: 10, padding: "0.7rem 1rem", marginBottom: "1.2rem", fontSize: "0.8rem", color: "#475569" }}>
                🎯 Fasilitas dipilih: <b style={{ color: "#1d4ed8" }}>{form.facilities.join(" · ")}</b>
              </div>
            )}

            <div style={{ display: "flex", gap: "0.8rem" }}>
              <button type="submit" disabled={saving} style={{ background: saving ? "#475569" : "#2563eb", border: "none", borderRadius: 10, padding: "0.75rem 2rem", color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", transition: "all 0.2s" }}>
                {saving ? "⏳ Menyimpan..." : editBus ? "💾 Simpan Perubahan" : "➕ Tambah Bus"}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditBus(null); }} style={{ background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.75rem 1.4rem", color: "#475569", fontFamily: "inherit", fontSize: "0.9rem", cursor: "pointer" }}>
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter & Search bar */}
      <div style={{ display: "flex", gap: "0.7rem", marginBottom: "1.2rem", flexWrap: "wrap", alignItems: "center" }}>
        {[["all", "Semua Bus"], ["1", "Aktif"], ["0", "Nonaktif"]].map(([val, lbl]) => (
          <button key={val} onClick={() => setFilterActive(val as "all" | "1" | "0")} style={{ padding: "0.45rem 0.9rem", borderRadius: 8, border: `1px solid ${filterActive === val ? "rgba(37,99,235,0.4)" : "rgba(15,23,42,0.1)"}`, background: filterActive === val ? "rgba(37,99,235,0.15)" : "rgba(15,23,42,0.04)", color: filterActive === val ? "#2563eb" : "#475569", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}>
            {lbl}
          </button>
        ))}
        <input placeholder="Cari plat, operator, kelas..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...inp, width: 240, marginLeft: "auto" }} />
      </div>

      {/* Grid cards */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "4rem", color: "#475569" }}>
          <div style={{ fontSize: "3rem", marginBottom: "0.8rem" }}>🚌</div>
          <div style={{ fontWeight: 600 }}>Tidak ada bus ditemukan</div>
          <div style={{ fontSize: "0.85rem", marginTop: "0.4rem" }}>Tambah bus baru dengan tombol di atas</div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "1rem" }}>
          {filtered.map(b => {
            const facilities: string[] = Array.isArray(b.facilities) ? b.facilities : [];
            const isInactive = !b.is_active;
            return (
              <div key={b.id} style={{ background: "rgba(15,23,42,0.04)", border: `1px solid ${isInactive ? "rgba(100,116,139,0.2)" : "rgba(15,23,42,0.08)"}`, borderRadius: 18, overflow: "hidden", opacity: isInactive ? 0.65 : 1, transition: "all 0.2s", position: "relative" }}>
                {/* Status ribbon */}
                {isInactive && (
                  <div style={{ position: "absolute", top: 12, right: 12, background: "rgba(100,116,139,0.2)", border: "1px solid rgba(100,116,139,0.3)", borderRadius: 100, padding: "0.15rem 0.6rem", fontSize: "0.65rem", fontWeight: 700, color: "#475569" }}>NONAKTIF</div>
                )}

                {/* Card header - operator color bar */}
                <div style={{ height: 4, background: b.operator_color || "#2563eb" }} />

                <div style={{ padding: "1.2rem 1.3rem" }}>
                  {/* Operator + kelas */}
                  <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", marginBottom: "1rem" }}>
                    <div style={{ width: 44, height: 44, background: b.operator_bg || "rgba(37,99,235,0.15)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4rem", flexShrink: 0 }}>
                      {b.operator_icon}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "#14223b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.operator_name}</div>
                      <div style={{ fontSize: "0.75rem", color: "#475569", marginTop: 1 }}>{b.bus_class}</div>
                    </div>
                  </div>

                  {/* Plat + kursi */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.7rem", marginBottom: "0.9rem" }}>
                    <div style={{ background: "rgba(15,23,42,0.06)", borderRadius: 10, padding: "0.6rem 0.8rem" }}>
                      <div style={{ fontSize: "0.62rem", color: "#475569", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>Plat Nomor</div>
                      <div style={{ fontWeight: 800, fontSize: "1rem", color: "#2563eb", letterSpacing: "0.05em" }}>{b.plate_number}</div>
                    </div>
                    <div style={{ background: "rgba(15,23,42,0.06)", borderRadius: 10, padding: "0.6rem 0.8rem" }}>
                      <div style={{ fontSize: "0.62rem", color: "#475569", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>Kapasitas</div>
                      <div style={{ fontWeight: 800, fontSize: "1rem", color: "#0369a1" }}>{fmt(b.total_seats)} kursi</div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "0.9rem" }}>
                    <div style={{ fontSize: "0.78rem", color: "#475569" }}>📅 Jadwal: <b style={{ color: "#14223b" }}>{b.total_schedules}</b></div>
                    <div style={{ fontSize: "0.78rem", color: "#475569" }}>🎫 Booking: <b style={{ color: "#15803d" }}>{b.total_bookings}</b></div>
                  </div>

                  {/* Fasilitas */}
                  {facilities.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "1rem" }}>
                      {facilities.map(f => (
                        <span key={f} style={{ background: "rgba(15,23,42,0.06)", border: "1px solid rgba(15,23,42,0.09)", borderRadius: 100, padding: "0.2rem 0.6rem", fontSize: "0.68rem", color: f === "AC" ? "#0369a1" : f === "WiFi" ? "#6d28d9" : "#475569", fontWeight: 500 }}>{f}</span>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div style={{ display: "flex", gap: "0.5rem", paddingTop: "0.8rem", borderTop: "1px solid rgba(15,23,42,0.06)" }}>
                    <button onClick={() => openEdit(b)} style={{ flex: 1, padding: "0.5rem", background: "rgba(56,189,248,0.15)", border: "1px solid rgba(56,189,248,0.25)", borderRadius: 9, color: "#0369a1", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer", transition: "all 0.15s" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(56,189,248,0.25)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "rgba(56,189,248,0.15)")}>
                      ✏️ Edit
                    </button>
                    {isInactive ? (
                      <button onClick={() => handleReactivate(b)} style={{ flex: 1, padding: "0.5rem", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 9, color: "#15803d", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}>
                        ▶ Aktifkan
                      </button>
                    ) : (
                      <button onClick={() => handleDelete(b)} disabled={deleting === b.id} style={{ flex: 1, padding: "0.5rem", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 9, color: "#b91c1c", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 700, cursor: deleting === b.id ? "not-allowed" : "pointer", opacity: deleting === b.id ? 0.5 : 1 }}>
                        {deleting === b.id ? "⏳" : "🗑️ Nonaktif"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style>{`@media(max-width:768px){div[style*="repeat(auto-fill"]{grid-template-columns:1fr!important}div[style*="repeat(4"]{grid-template-columns:1fr 1fr!important}}`}</style>
    </div>
  );
}
