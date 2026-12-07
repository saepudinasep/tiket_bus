"use client";
import { useEffect, useState, useCallback } from "react";
import { useNotifications } from "@/app/components/ui/Notifications";

interface AdminUser { id: number; name: string; email: string; role: string; is_active: number; last_login: string | null; created_at: string; }

const ROLE_MAP: Record<string, { label: string; color: string; bg: string }> = {
  superadmin: { label: "Super Admin", color: "#2563eb", bg: "rgba(37,99,235,0.15)" },
  admin:      { label: "Admin",       color: "#0369a1", bg: "rgba(56,189,248,0.15)" },
  petugas:    { label: "Petugas",     color: "#15803d", bg: "rgba(34,197,94,0.15)"  },
};

export default function AdminUsersPage() {
  const { confirm } = useNotifications();
  const [users,   setUsers]   = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form,    setForm]    = useState({ name: "", email: "", password: "", role: "petugas" });
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState<{ type: "success"|"error"; text: string }|null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const j = await fetch("/api/admin/users").then(r => r.json());
    if (j.success) setUsers(j.data);
    else if (j.message?.includes("ditolak")) setMsg({ type: "error", text: "Hanya Super Admin yang dapat mengakses halaman ini." });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setMsg(null);
    const j = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }).then(r => r.json());
    setMsg({ type: j.success ? "success" : "error", text: j.message });
    if (j.success) { load(); setShowAdd(false); setForm({ name: "", email: "", password: "", role: "petugas" }); }
    setSaving(false);
  };

  const toggleActive = async (u: AdminUser) => {
    const j = await fetch(`/api/admin/users/${u.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !u.is_active }) }).then(r => r.json());
    setMsg({ type: j.success ? "success" : "error", text: j.message });
    if (j.success) load();
  };

  const handleDelete = async (u: AdminUser) => {
    if (!await confirm(`Hapus user ${u.name}?`, { confirmLabel: "Hapus" })) return;
    const j = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" }).then(r => r.json());
    setMsg({ type: j.success ? "success" : "error", text: j.message });
    if (j.success) load();
  };

  const inp: React.CSSProperties = { background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.65rem 0.9rem", color: "#14223b", fontFamily: "inherit", fontSize: "0.875rem", outline: "none", width: "100%", transition: "border-color 0.2s" };

  return (
    <div style={{ padding: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b" }}>👥 Kelola User</h1>
          <p style={{ color: "#475569", fontSize: "0.875rem" }}>Manajemen akun admin dan petugas</p>
        </div>
        <button onClick={() => setShowAdd(true)} style={{ background: "#2563eb", border: "none", borderRadius: 10, padding: "0.65rem 1.3rem", color: "#fff", fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 700, cursor: "pointer" }}>
          ➕ Tambah User
        </button>
      </div>

      {msg && (
        <div style={{ background: msg.type === "success" ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)", border: `1px solid ${msg.type === "success" ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`, borderRadius: 12, padding: "0.8rem 1rem", marginBottom: "1rem", color: msg.type === "success" ? "#15803d" : "#b91c1c", fontSize: "0.875rem", display: "flex", justifyContent: "space-between" }}>
          {msg.type === "success" ? "✅" : "❌"} {msg.text}
          <button onClick={() => setMsg(null)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer" }}>✕</button>
        </div>
      )}

      {showAdd && (
        <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 16, padding: "1.5rem", marginBottom: "1.5rem" }}>
          <div style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "1.2rem", display: "flex", justifyContent: "space-between" }}>
            ➕ Tambah User Baru
            <button onClick={() => setShowAdd(false)} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: "1.2rem" }}>✕</button>
          </div>
          <form onSubmit={handleAdd}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
              {[["Nama Lengkap", "name", "text", "Nama user"], ["Email", "email", "email", "user@busgo.id"], ["Password", "password", "password", "Min 8 karakter"]].map(([lbl, key, type, ph]) => (
                <div key={key}>
                  <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>{lbl} *</label>
                  <input type={type} required placeholder={ph} value={form[key as keyof typeof form]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} style={inp}
                    onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Role *</label>
                <select required value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} style={inp}
                  onFocus={e => (e.target.style.borderColor = "rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor = "rgba(15,23,42,0.1)")}>
                  <option value="petugas">Petugas</option>
                  <option value="admin">Admin</option>
                  <option value="superadmin">Super Admin</option>
                </select>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.7rem" }}>
              <button type="submit" disabled={saving} style={{ background: "#2563eb", border: "none", borderRadius: 10, padding: "0.65rem 1.5rem", color: "#fff", fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1 }}>
                {saving ? "⏳ Menyimpan..." : "Tambah User"}
              </button>
              <button type="button" onClick={() => setShowAdd(false)} style={{ background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.65rem 1.2rem", color: "#475569", fontFamily: "inherit", fontSize: "0.875rem", cursor: "pointer" }}>
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.08)", borderRadius: 16, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(15,23,42,0.07)" }}>
              {["Nama & Email", "Role", "Status", "Last Login", "Aksi"].map(h => (
                <th key={h} style={{ padding: "0.75rem 1.2rem", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#475569" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: "3rem", textAlign: "center", color: "#475569" }}>⏳ Memuat...</td></tr>
            ) : users.map((u, i) => {
              const rm = ROLE_MAP[u.role] ?? ROLE_MAP.petugas;
              return (
                <tr key={u.id} style={{ borderBottom: "1px solid rgba(15,23,42,0.05)", background: i % 2 === 0 ? "transparent" : "rgba(15,23,42,0.02)" }}>
                  <td style={{ padding: "0.9rem 1.2rem" }}>
                    <div style={{ fontWeight: 700, fontSize: "0.875rem" }}>{u.name}</div>
                    <div style={{ fontSize: "0.75rem", color: "#475569" }}>{u.email}</div>
                  </td>
                  <td style={{ padding: "0.9rem 1.2rem" }}>
                    <span style={{ background: rm.bg, color: rm.color, border: `1px solid ${rm.color}40`, borderRadius: 100, padding: "0.2rem 0.7rem", fontSize: "0.72rem", fontWeight: 700 }}>{rm.label}</span>
                  </td>
                  <td style={{ padding: "0.9rem 1.2rem" }}>
                    <span style={{ background: u.is_active ? "rgba(34,197,94,0.15)" : "rgba(100,116,139,0.15)", color: u.is_active ? "#15803d" : "#475569", borderRadius: 100, padding: "0.2rem 0.7rem", fontSize: "0.72rem", fontWeight: 700 }}>
                      {u.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td style={{ padding: "0.9rem 1.2rem", fontSize: "0.8rem", color: "#475569" }}>
                    {u.last_login ? new Date(u.last_login).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}
                  </td>
                  <td style={{ padding: "0.9rem 1.2rem" }}>
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      <button onClick={() => toggleActive(u)} style={{ background: u.is_active ? "rgba(245,158,11,0.15)" : "rgba(34,197,94,0.15)", border: `1px solid ${u.is_active ? "rgba(245,158,11,0.3)" : "rgba(34,197,94,0.3)"}`, borderRadius: 7, padding: "0.35rem 0.7rem", color: u.is_active ? "#a16207" : "#15803d", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>
                        {u.is_active ? "⏸️ Nonaktifkan" : "▶️ Aktifkan"}
                      </button>
                      <button onClick={() => handleDelete(u)} style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 7, padding: "0.35rem 0.7rem", color: "#b91c1c", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
