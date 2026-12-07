"use client";

import { useEffect, useState } from "react";
import { useNotifications } from "@/app/components/ui/Notifications";

interface Route {
  id: number;
  from_city: string;
  to_city: string;
  distance_km: number | null;
}

interface ApiResponse {
  success: boolean;
  message?: string;
  data?: Route | Route[];
}

const emptyForm = { from_city: "", to_city: "", distance_km: "" };
const inputStyle: React.CSSProperties = {
  width: "100%", background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)",
  borderRadius: 10, padding: "0.7rem 0.9rem", color: "#14223b", fontFamily: "inherit", fontSize: "0.875rem",
};
const labelStyle: React.CSSProperties = {
  display: "block", marginBottom: "0.4rem", fontSize: "0.7rem", fontWeight: 700,
  textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569",
};
const secondaryButton: React.CSSProperties = {
  background: "rgba(15,23,42,0.06)", border: "1px solid rgba(15,23,42,0.1)",
  borderRadius: 10, padding: "0.65rem 1rem", color: "#475569", fontFamily: "inherit", cursor: "pointer",
};

export default function RoutesClient() {
  const { confirm } = useNotifications();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Route | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/admin/routes", { signal: controller.signal });
        const result: ApiResponse = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || "Gagal memuat rute.");
        }
        setRoutes(result.data);
        setLoadError("");
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error instanceof Error ? error.message : "Gagal memuat rute.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [retry]);

  function openForm(route?: Route) {
    setEditing(route ?? null);
    setForm(route ? {
      from_city: route.from_city, to_city: route.to_city,
      distance_km: route.distance_km === null ? "" : String(route.distance_km),
    } : emptyForm);
    setMessage(null);
    setShowForm(true);
  }

  async function saveRoute(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editing && (form.from_city.trim() !== editing.from_city || form.to_city.trim() !== editing.to_city) &&
      !await confirm("Perubahan kota akan mengubah rute pada semua jadwal terkait, termasuk histori. Lanjutkan?")) return;
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch(editing ? `/api/admin/routes/${editing.id}` : "/api/admin/routes", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from_city: form.from_city, to_city: form.to_city,
          distance_km: form.distance_km === "" ? null : Number(form.distance_km),
        }),
      });
      const result: ApiResponse = await response.json();
      if (!response.ok || !result.success || !result.data || Array.isArray(result.data)) {
        throw new Error(result.message || "Gagal menyimpan rute.");
      }
      const saved = result.data;
      setRoutes((current) => editing ? current.map((route) => route.id === editing.id ? saved : route) : [...current, saved]);
      setShowForm(false);
      setEditing(null);
      setMessage({ type: "success", text: result.message || "Rute berhasil disimpan." });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Gagal menyimpan rute." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteRoute(route: Route) {
    if (!await confirm(`Hapus rute ${route.from_city} → ${route.to_city}?`, { confirmLabel: "Hapus" })) return;
    setDeleting(route.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/routes/${route.id}`, { method: "DELETE" });
      const result: ApiResponse = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal menghapus rute.");
      setRoutes((current) => current.filter((item) => item.id !== route.id));
      if (editing?.id === route.id) { setShowForm(false); setEditing(null); }
      setMessage({ type: "success", text: result.message || "Rute berhasil dihapus." });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Gagal menghapus rute." });
    } finally {
      setDeleting(null);
    }
  }

  const term = search.trim().toLocaleLowerCase("id-ID");
  const filtered = routes.filter((route) =>
    `${route.from_city} ${route.to_city}`.toLocaleLowerCase("id-ID").includes(term),
  ).sort((a, b) => a.from_city.localeCompare(b.from_city, "id") || a.to_city.localeCompare(b.to_city, "id"));

  return (
    <div style={{ padding: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b", marginBottom: "0.3rem" }}>🗺️ Kelola Rute</h1>
          <p style={{ color: "#475569", fontSize: "0.875rem" }}>{loading ? "Memuat rute..." : loadError ? "Data rute belum tersedia" : `Total: ${routes.length} rute`}</p>
        </div>
        <button type="button" onClick={() => openForm()} disabled={loading || !!loadError || saving || deleting !== null} style={{ background: "#2563eb", border: 0, borderRadius: 10, padding: "0.7rem 1.4rem", color: "#fff", fontFamily: "inherit", fontWeight: 700, cursor: "pointer" }}>➕ Tambah Rute</button>
      </div>

      {message && (
        <div role={message.type === "error" ? "alert" : "status"} style={{ background: message.type === "error" ? "rgba(239,68,68,0.12)" : "rgba(34,197,94,0.12)", border: `1px solid ${message.type === "error" ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)"}`, color: message.type === "error" ? "#b91c1c" : "#15803d", borderRadius: 12, padding: "0.8rem 1rem", marginBottom: "1.2rem" }}>
          {message.text}
        </div>
      )}

      {showForm && (
        <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(37,99,235,0.2)", borderRadius: 20, padding: "1.8rem", marginBottom: "1.5rem" }}>
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, marginBottom: "1.2rem" }}>{editing ? "✏️ Edit Rute" : "➕ Tambah Rute Baru"}</h2>
          <form onSubmit={saveRoute}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))", gap: "1rem", marginBottom: "1.2rem" }}>
              <div>
                <label htmlFor="route-from" style={labelStyle}>Kota Asal *</label>
                <input id="route-from" required maxLength={100} value={form.from_city} onChange={(e) => setForm((f) => ({ ...f, from_city: e.target.value }))} placeholder="Contoh: Jakarta" style={inputStyle} />
              </div>
              <div>
                <label htmlFor="route-to" style={labelStyle}>Kota Tujuan *</label>
                <input id="route-to" required maxLength={100} value={form.to_city} onChange={(e) => setForm((f) => ({ ...f, to_city: e.target.value }))} placeholder="Contoh: Bandung" style={inputStyle} />
              </div>
              <div>
                <label htmlFor="route-distance" style={labelStyle}>Jarak (km)</label>
                <input id="route-distance" type="number" min="1" max="2147483647" step="1" value={form.distance_km} onChange={(e) => setForm((f) => ({ ...f, distance_km: e.target.value }))} placeholder="Opsional" style={inputStyle} />
              </div>
            </div>
            {editing && <p style={{ color: "#475569", fontSize: "0.8rem", marginBottom: "1rem" }}>Perubahan kota berlaku juga untuk jadwal dan histori terkait.</p>}
            <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap" }}>
              <button type="submit" disabled={saving} style={{ background: "#2563eb", border: 0, borderRadius: 10, padding: "0.7rem 1.4rem", color: "#fff", fontFamily: "inherit", fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1 }}>{saving ? "Menyimpan..." : editing ? "💾 Simpan Perubahan" : "➕ Tambah Rute"}</button>
              <button type="button" disabled={saving} onClick={() => setShowForm(false)} style={secondaryButton}>Batal</button>
            </div>
          </form>
        </div>
      )}

      {loadError ? (
        <div role="alert" style={{ color: "#b91c1c", padding: "1rem 0" }}>
          {loadError}{" "}
          <button type="button" onClick={() => { setLoading(true); setRetry((value) => value + 1); }} style={secondaryButton}>Coba lagi</button>
        </div>
      ) : !loading && (
        <>
          <input aria-label="Cari rute" placeholder="Cari kota asal atau tujuan..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...inputStyle, maxWidth: 320, marginBottom: "1.2rem" }} />
          {filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "4rem 1rem", color: "#475569" }}>
              <div style={{ fontSize: "3rem", marginBottom: "0.8rem" }}>🗺️</div>
              <div style={{ fontWeight: 600 }}>{search ? "Tidak ada rute yang cocok" : "Belum ada rute"}</div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))", gap: "1rem" }}>
              {filtered.map((route) => (
                <div key={route.id} style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.08)", borderRadius: 18, padding: "1.3rem" }}>
                  <div style={{ color: "#475569", fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "0.65rem" }}>Rute perjalanan</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", fontWeight: 700, fontSize: "1rem" }}>
                    <span>{route.from_city}</span><span style={{ color: "#2563eb" }}>→</span><span>{route.to_city}</span>
                  </div>
                  <div style={{ color: "#475569", fontSize: "0.82rem", margin: "0.8rem 0 1.2rem" }}>📍 {route.distance_km === null ? "Jarak belum tersedia" : `${Number(route.distance_km).toLocaleString("id-ID")} km`}</div>
                  <div style={{ display: "flex", gap: "0.6rem" }}>
                    <button type="button" disabled={saving || deleting !== null} onClick={() => openForm(route)} style={secondaryButton}>✏️ Edit</button>
                    <button type="button" disabled={saving || deleting !== null} onClick={() => void deleteRoute(route)} style={{ ...secondaryButton, color: "#b91c1c", borderColor: "rgba(239,68,68,0.25)" }}>{deleting === route.id ? "Menghapus..." : "🗑️ Hapus"}</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
