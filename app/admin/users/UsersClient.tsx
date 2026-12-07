"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useNotifications } from "@/app/components/ui/Notifications";

interface AdminUser { id: number; name: string; email: string; role: string; is_active: number; last_login: string | null; created_at: string; }

interface Props { initialUsers: AdminUser[]; }

const ROLE_MAP: Record<string, { label: string; color: string; bg: string }> = {
  superadmin: { label: "Super Admin", color: "#2563eb", bg: "rgba(37,99,235,0.15)" },
  admin:      { label: "Admin",       color: "#0369a1", bg: "rgba(56,189,248,0.15)" },
  petugas:    { label: "Petugas",     color: "#15803d", bg: "rgba(34,197,94,0.15)"  },
};

export default function UsersClient({ initialUsers }: Props) {
  const { confirm } = useNotifications();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [users,   setUsers]   = useState(initialUsers);
  const [showAdd, setShowAdd] = useState(false);
  const [form,    setForm]    = useState({ name: "", email: "", password: "", role: "petugas" });
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState<{ type: "success"|"error"; text: string }|null>(null);

  const inp: React.CSSProperties = { background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.65rem 0.9rem", color: "#14223b", fontFamily: "inherit", fontSize: "0.875rem", outline: "none", width: "100%", transition: "border-color 0.2s" };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setMsg(null);
    const res  = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const json = await res.json();
    setMsg({ type: json.success ? "success" : "error", text: json.message });
    if (json.success) {
      startTransition(() => router.refresh());
      setShowAdd(false);
      setForm({ name: "", email: "", password: "", role: "petugas" });
    }
    setSaving(false);
  };

  const toggleActive = async (u: AdminUser) => {
    const res  = await fetch(`/api/admin/users/${u.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: u.is_active ? 0 : 1 }) });
    const json = await res.json();
    setMsg({ type: json.success ? "success" : "error", text: json.message });
    if (json.success) setUsers(prev => prev.map(p => p.id === u.id ? { ...p, is_active: u.is_active ? 0 : 1 } : p));
  };

  const handleDelete = async (u: AdminUser) => {
    if (!await confirm(`Hapus user ${u.name}? Aksi ini tidak bisa dibatalkan.`, { confirmLabel: "Hapus" })) return;
    const res  = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const json = await res.json();
    setMsg({ type: json.success ? "success" : "error", text: json.message });
    if (json.success) setUsers(prev => prev.filter(p => p.id !== u.id));
  };

  return (
    <div style={{ padding: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b" }}>👥 Kelola User</h1>
          <p style={{ color: "#475569", fontSize: "0.875rem" }}>Manajemen akun admin dan petugas · {users.length} user terdaftar</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} style={{ background: showAdd ? "rgba(15,23,42,0.07)" : "#2563eb", border: "none", borderRadius: 10, padding: "0.65rem 1.3rem", color: showAdd ? "#14223b" : "#fff", fontFamily: "inherit", fontSize: "0.875rem", fontWeight: 700, cursor: "pointer" }}>
          {showAdd ? "✕ Tutup" : "➕ Tambah User"}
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
          <div style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "1.2rem" }}>➕ Tambah User Baru</div>
          <form onSubmit={handleAdd}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
              {[["Nama Lengkap","name","text","Nama user"],["Email","email","email","user@busgo.id"],["Password","password","password","Min 8 karakter"]].map(([lbl,key,type,ph]) => (
                <div key={key}>
                  <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>{lbl} *</label>
                  <input type={type} required placeholder={ph} value={form[key as keyof typeof form]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} style={inp} minLength={key === "password" ? 8 : undefined}
                    onFocus={e => (e.target.style.borderColor="rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor="rgba(15,23,42,0.1)")} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", display: "block", marginBottom: "0.3rem" }}>Role *</label>
                <select required value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} style={inp}
                  onFocus={e => (e.target.style.borderColor="rgba(37,99,235,0.5)")} onBlur={e => (e.target.style.borderColor="rgba(15,23,42,0.1)")}>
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
              <button type="button" onClick={() => setShowAdd(false)} style={{ background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.65rem 1.2rem", color: "#475569", fontFamily: "inherit", fontSize: "0.875rem", cursor: "pointer" }}>Batal</button>
            </div>
          </form>
        </div>
      )}

      <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.08)", borderRadius: 16, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "rgba(15,23,42,0.05)", borderBottom: "1px solid rgba(15,23,42,0.08)" }}>
              {["Nama & Email", "Role", "Status", "Last Login", "Bergabung", "Aksi"].map(h => (
                <th key={h} style={{ padding: "0.75rem 1.2rem", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#475569" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => {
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
                      {u.is_active ? "✓ Aktif" : "✕ Nonaktif"}
                    </span>
                  </td>
                  <td style={{ padding: "0.9rem 1.2rem", fontSize: "0.8rem", color: "#475569" }}>
                    {u.last_login ? new Date(u.last_login).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}
                  </td>
                  <td style={{ padding: "0.9rem 1.2rem", fontSize: "0.8rem", color: "#475569" }}>
                    {new Date(u.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                  </td>
                  <td style={{ padding: "0.9rem 1.2rem" }}>
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      <button onClick={() => toggleActive(u)} style={{ background: u.is_active ? "rgba(245,158,11,0.15)" : "rgba(34,197,94,0.15)", border: `1px solid ${u.is_active ? "rgba(245,158,11,0.3)" : "rgba(34,197,94,0.3)"}`, borderRadius: 7, padding: "0.35rem 0.7rem", color: u.is_active ? "#a16207" : "#15803d", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
                        {u.is_active ? "⏸ Nonaktif" : "▶ Aktifkan"}
                      </button>
                      <button onClick={() => handleDelete(u)} style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 7, padding: "0.35rem 0.6rem", color: "#b91c1c", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>🗑️</button>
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
