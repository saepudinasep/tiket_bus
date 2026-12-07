"use client";

import { useEffect, useState } from "react";
import { EDITABLE_PERMISSIONS, type EditableRole, type Permission } from "@/lib/permissions";

type Matrix = Record<EditableRole, Permission[]>;
type Row = { role: EditableRole; permission: Permission; allowed: number };
const buttonStyle: React.CSSProperties = {
  background: "#2563eb", border: 0, borderRadius: 10, padding: "0.7rem 1.4rem",
  color: "#fff", fontFamily: "inherit", fontWeight: 700, cursor: "pointer",
};

export default function PermissionsClient() {
  const [matrix, setMatrix] = useState<Matrix>({ admin: [], petugas: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState<EditableRole | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/admin/permissions", { signal: controller.signal });
        const result: { success: boolean; data?: Row[]; message?: string } = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) throw new Error(result.message || "Gagal memuat permission.");
        const next: Matrix = { admin: [], petugas: [] };
        for (const row of result.data) {
          if ((row.role === "admin" || row.role === "petugas") && row.allowed === 1 &&
              EDITABLE_PERMISSIONS.some((item) => item.key === row.permission)) next[row.role].push(row.permission);
        }
        setMatrix(next);
        setLoadError("");
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : "Gagal memuat permission.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [revision]);

  function toggle(role: EditableRole, key: Permission, enabled: boolean) {
    setMatrix((current) => {
      const selected = new Set(current[role]);
      if (enabled) selected.add(key); else selected.delete(key);
      if (enabled && key === "schedules.manage") selected.add("schedules.view");
      if (enabled && key === "bookings.manage") selected.add("bookings.view");
      if (enabled && key === "dashboard.revenue") selected.add("dashboard.view");
      if (!enabled && key === "schedules.view") selected.delete("schedules.manage");
      if (!enabled && key === "bookings.view") selected.delete("bookings.manage");
      if (!enabled && key === "dashboard.view") selected.delete("dashboard.revenue");
      return { ...current, [role]: [...selected] };
    });
  }

  async function save(role: EditableRole) {
    setSaving(role);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/permissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, permissions: matrix[role] }),
      });
      const result: { success: boolean; message?: string } = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal menyimpan permission.");
      setMessage({ type: "success", text: result.message || "Permission berhasil diperbarui." });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Gagal menyimpan permission." });
    } finally {
      setSaving(null);
    }
  }

  return (
    <div style={{ padding: "2rem" }}>
      <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b", marginBottom: "0.3rem" }}>🔐 Kelola Hak Akses</h1>
      <p style={{ color: "#475569", fontSize: "0.875rem", marginBottom: "1.5rem" }}>Atur akses admin dan petugas. Superadmin selalu memiliki semua akses, termasuk pengelolaan pengguna dan permission.</p>
      {message && <div role={message.type === "error" ? "alert" : "status"} style={{ color: message.type === "error" ? "#b91c1c" : "#15803d", marginBottom: "1rem" }}>{message.text}</div>}
      {loading ? <p>Memuat permission...</p> : loadError ? (
        <div role="alert" style={{ color: "#b91c1c" }}>{loadError} <button type="button" onClick={() => { setLoading(true); setRevision((value) => value + 1); }} style={buttonStyle}>Coba lagi</button></div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: "1rem" }}>
          {(["admin", "petugas"] as const).map((role) => (
            <section key={role} style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.08)", borderRadius: 18, padding: "1.5rem" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "1rem", textTransform: "capitalize" }}>{role}</h2>
              <div style={{ display: "grid", gap: "0.8rem", marginBottom: "1.5rem" }}>
                {EDITABLE_PERMISSIONS.map((item) => (
                  <label key={item.key} style={{ display: "flex", alignItems: "center", gap: "0.7rem", color: "#475569", fontSize: "0.875rem" }}>
                    <input type="checkbox" checked={matrix[role].includes(item.key)} disabled={saving !== null} onChange={(event) => toggle(role, item.key, event.target.checked)} />
                    {item.label}
                  </label>
                ))}
              </div>
              <button type="button" disabled={saving !== null} onClick={() => void save(role)} style={{ ...buttonStyle, opacity: saving ? 0.7 : 1 }}>
                {saving === role ? "Menyimpan..." : "Simpan Hak Akses"}
              </button>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
