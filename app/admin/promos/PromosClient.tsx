"use client";

import { useEffect, useState } from "react";
import { useNotifications } from "@/app/components/ui/Notifications";

interface Promo {
  id: number;
  code: string;
  discount_pct: number;
  max_uses: number | null;
  used_count: number | null;
  valid_from: string;
  valid_until: string;
  is_active: number | null;
  is_featured: number;
  status: "active" | "inactive" | "upcoming" | "expired" | "exhausted";
}

interface ApiResponse {
  success: boolean;
  message?: string;
  data?: Promo[];
}

const emptyForm = { code: "", discount_pct: "", max_uses: "", valid_from: "", valid_until: "", is_active: 1 };
const inputStyle: React.CSSProperties = {
  width: "100%", background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)",
  borderRadius: 10, padding: "0.7rem 0.9rem", color: "#14223b", colorScheme: "light", fontFamily: "inherit", fontSize: "0.875rem",
};
const labelStyle: React.CSSProperties = {
  display: "block", marginBottom: "0.4rem", fontSize: "0.7rem", fontWeight: 700,
  textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569",
};
const secondaryButton: React.CSSProperties = {
  background: "rgba(15,23,42,0.06)", border: "1px solid rgba(15,23,42,0.1)",
  borderRadius: 10, padding: "0.65rem 1rem", color: "#475569", fontFamily: "inherit", cursor: "pointer",
};
const statusInfo: Record<Promo["status"], { label: string; color: string }> = {
  active: { label: "Aktif", color: "#15803d" },
  inactive: { label: "Nonaktif", color: "#475569" },
  upcoming: { label: "Belum berlaku", color: "#0369a1" },
  expired: { label: "Kedaluwarsa", color: "#475569" },
  exhausted: { label: "Kuota habis", color: "#a16207" },
};

function formatDate(date: string) {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

export default function PromosClient() {
  const { confirm } = useNotifications();
  const [promos, setPromos] = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Promo | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/admin/promos", { signal: controller.signal });
        const result: ApiResponse = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) throw new Error(result.message || "Gagal memuat promo.");
        setPromos(result.data);
        setLoadError("");
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : "Gagal memuat promo.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [revision]);

  function refresh() {
    setLoading(true);
    setRevision((value) => value + 1);
  }

  function openForm(promo?: Promo) {
    setEditing(promo ?? null);
    setForm(promo ? {
      code: promo.code,
      discount_pct: String(promo.discount_pct),
      max_uses: promo.max_uses === null ? "" : String(promo.max_uses),
      valid_from: promo.valid_from,
      valid_until: promo.valid_until,
      is_active: promo.is_active === 1 ? 1 : 0,
    } : emptyForm);
    setMessage(null);
    setShowForm(true);
  }

  async function savePromo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editing && editing.used_count !== null && editing.used_count > 0 && form.code.trim().toUpperCase() !== editing.code &&
      !await confirm("Riwayat pemesanan tetap menyimpan kode lama. Ubah kode promo ini?")) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(editing ? `/api/admin/promos/${editing.id}` : "/api/admin/promos", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, discount_pct: Number(form.discount_pct), max_uses: Number(form.max_uses) }),
      });
      const result: ApiResponse = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal menyimpan promo.");
      setShowForm(false);
      setEditing(null);
      setMessage({ type: "success", text: result.message || "Promo berhasil disimpan." });
      refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Gagal menyimpan promo." });
    } finally {
      setBusy(false);
    }
  }

  async function changePromo(promo: Promo, action: "toggle" | "delete" | "banner") {
    if (action === "delete" && !await confirm(`Hapus promo ${promo.code}?`, { confirmLabel: "Hapus" })) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(action === "banner" ? "/api/admin/promos/featured" : `/api/admin/promos/${promo.id}`, action === "delete" ? { method: "DELETE" } : {
        method: action === "banner" ? "PUT" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "banner" ? { promo_id: promo.is_featured ? null : promo.id } : { is_active: promo.is_active === 1 ? 0 : 1 }),
      });
      const result: ApiResponse = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal mengubah promo.");
      if (editing?.id === promo.id) { setShowForm(false); setEditing(null); }
      setMessage({ type: "success", text: result.message || "Promo berhasil diperbarui." });
      refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Gagal mengubah promo." });
    } finally {
      setBusy(false);
    }
  }

  const filtered = promos.filter((promo) => promo.code.toLocaleLowerCase("id-ID").includes(search.trim().toLocaleLowerCase("id-ID")));

  return (
    <div style={{ padding: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b", marginBottom: "0.3rem" }}>🏷️ Kelola Kode Promo</h1>
          <p style={{ color: "#475569", fontSize: "0.875rem" }}>{loading ? "Memuat promo..." : loadError ? "Data promo belum tersedia" : `Total: ${promos.length} promo`}</p>
          <p style={{ color: "#475569", fontSize: "0.8rem", marginTop: "0.4rem" }}>Pilih satu promo untuk banner; promo hanya tampil saat aktif, berlaku, dan kuota tersedia.</p>
        </div>
        <button type="button" onClick={() => openForm()} disabled={loading || !!loadError || busy} style={{ background: "#2563eb", border: 0, borderRadius: 10, padding: "0.7rem 1.4rem", color: "#fff", fontFamily: "inherit", fontWeight: 700, cursor: "pointer" }}>➕ Tambah Promo</button>
      </div>

      {message && (
        <div role={message.type === "error" ? "alert" : "status"} style={{ background: message.type === "error" ? "rgba(239,68,68,0.12)" : "rgba(34,197,94,0.12)", border: `1px solid ${message.type === "error" ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)"}`, color: message.type === "error" ? "#b91c1c" : "#15803d", borderRadius: 12, padding: "0.8rem 1rem", marginBottom: "1.2rem" }}>{message.text}</div>
      )}

      {showForm && (
        <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(37,99,235,0.2)", borderRadius: 20, padding: "1.8rem", marginBottom: "1.5rem" }}>
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, marginBottom: "1.2rem" }}>{editing ? "✏️ Edit Promo" : "➕ Tambah Promo Baru"}</h2>
          <form onSubmit={savePromo}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))", gap: "1rem", marginBottom: "1.2rem" }}>
              <div><label htmlFor="promo-code" style={labelStyle}>Kode Promo *</label><input id="promo-code" required maxLength={30} pattern="\S+" title="Kode tidak boleh mengandung spasi" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="Contoh: HEMAT10" style={inputStyle} /></div>
              <div><label htmlFor="promo-discount" style={labelStyle}>Diskon (%) *</label><input id="promo-discount" type="number" required min="1" max="100" step="1" value={form.discount_pct} onChange={(e) => setForm((f) => ({ ...f, discount_pct: e.target.value }))} style={inputStyle} /></div>
              <div><label htmlFor="promo-limit" style={labelStyle}>Kuota Penggunaan *</label><input id="promo-limit" type="number" required min={Math.max(1, editing?.used_count ?? 0)} max="2147483647" step="1" value={form.max_uses} onChange={(e) => setForm((f) => ({ ...f, max_uses: e.target.value }))} style={inputStyle} /></div>
              <div><label htmlFor="promo-start" style={labelStyle}>Berlaku Mulai *</label><input id="promo-start" type="date" required min="1000-01-01" max="9999-12-31" value={form.valid_from} onChange={(e) => setForm((f) => ({ ...f, valid_from: e.target.value }))} style={inputStyle} /></div>
              <div><label htmlFor="promo-end" style={labelStyle}>Berlaku Sampai *</label><input id="promo-end" type="date" required min={form.valid_from || "1000-01-01"} max="9999-12-31" value={form.valid_until} onChange={(e) => setForm((f) => ({ ...f, valid_until: e.target.value }))} style={inputStyle} /></div>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#475569", fontSize: "0.85rem", marginBottom: "1rem" }}>
              <input type="checkbox" checked={form.is_active === 1} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked ? 1 : 0 }))} /> Promo aktif
            </label>
            {editing && <p style={{ color: "#475569", fontSize: "0.8rem", marginBottom: "1rem" }}>Sudah digunakan: {editing.used_count ?? "tidak tersedia"}. Riwayat pemesanan menyimpan kode dan diskon saat pemesanan.</p>}
            <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap" }}>
              <button type="submit" disabled={busy} style={{ background: "#2563eb", border: 0, borderRadius: 10, padding: "0.7rem 1.4rem", color: "#fff", fontFamily: "inherit", fontWeight: 700, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.7 : 1 }}>{busy ? "Menyimpan..." : editing ? "💾 Simpan Perubahan" : "➕ Tambah Promo"}</button>
              <button type="button" disabled={busy} onClick={() => setShowForm(false)} style={secondaryButton}>Batal</button>
            </div>
          </form>
        </div>
      )}

      {loadError ? (
        <div role="alert" style={{ color: "#b91c1c", padding: "1rem 0" }}>{loadError}{" "}<button type="button" onClick={refresh} style={secondaryButton}>Coba lagi</button></div>
      ) : !loading && (
        <>
          <input aria-label="Cari kode promo" placeholder="Cari kode promo..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...inputStyle, maxWidth: 320, marginBottom: "1.2rem" }} />
          {filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "4rem 1rem", color: "#475569" }}><div style={{ fontSize: "3rem", marginBottom: "0.8rem" }}>🏷️</div><div style={{ fontWeight: 600 }}>{search ? "Tidak ada promo yang cocok" : "Belum ada promo"}</div></div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))", gap: "1rem" }}>
              {filtered.map((promo) => (
                <div key={promo.id} style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.08)", borderRadius: 18, padding: "1.3rem" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.6rem", flexWrap: "wrap" }}>
                    <strong style={{ color: "#1d4ed8", fontSize: "1.05rem", overflowWrap: "anywhere" }}>{promo.code}</strong>
                    <span style={{ borderRadius: 100, padding: "0.2rem 0.7rem", fontSize: "0.72rem", fontWeight: 700, color: statusInfo[promo.status].color, background: `${statusInfo[promo.status].color}22` }}>{statusInfo[promo.status].label}</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: "1.5rem", marginTop: "0.8rem" }}>{promo.discount_pct}% <span style={{ color: "#475569", fontSize: "0.8rem", fontWeight: 500 }}>diskon</span></div>
                  <div style={{ color: "#475569", fontSize: "0.82rem", margin: "0.8rem 0 1.2rem", lineHeight: 1.8 }}>
                    <div>📅 {formatDate(promo.valid_from)} – {formatDate(promo.valid_until)}</div>
                    <div>🎟️ Digunakan: {promo.used_count ?? "—"} / {promo.max_uses ?? "—"}</div>
                    {promo.is_featured === 1 && <div>📌 Dipilih untuk banner{promo.status !== "active" ? " (belum tampil)" : ""}</div>}
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button type="button" disabled={busy || loading} onClick={() => openForm(promo)} style={secondaryButton}>✏️ Edit</button>
                    <button type="button" disabled={busy || loading} onClick={() => void changePromo(promo, "toggle")} style={{ ...secondaryButton, color: promo.is_active === 1 ? "#a16207" : "#15803d" }}>{promo.is_active === 1 ? "⏸️ Nonaktifkan" : "▶️ Aktifkan"}</button>
                    <button type="button" disabled={busy || loading} aria-pressed={promo.is_featured === 1} onClick={() => void changePromo(promo, "banner")} style={{ ...secondaryButton, color: "#1d4ed8" }}>{promo.is_featured === 1 ? "Hapus dari banner" : "Pilih untuk banner"}</button>
                    <button type="button" disabled={busy || loading || promo.used_count !== 0} title={promo.used_count !== 0 ? "Promo yang sudah digunakan tidak dapat dihapus" : "Hapus promo"} onClick={() => void changePromo(promo, "delete")} style={{ ...secondaryButton, color: "#b91c1c", borderColor: "rgba(239,68,68,0.25)", opacity: promo.used_count !== 0 ? 0.45 : 1 }}>🗑️ Hapus</button>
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
