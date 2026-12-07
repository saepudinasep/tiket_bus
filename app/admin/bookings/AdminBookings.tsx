"use client";
import { useEffect, useState, useCallback } from "react";
import { useAdminAccess } from "../components/AdminAccessContext";
import { useNotifications } from "@/app/components/ui/Notifications";

interface Booking {
  booking_code: string; contact_name: string; total_price: number;
  payment_status: string; booked_at: string;
  from_city: string; to_city: string; departure_time: string; depart_date: string;
  operator_name: string;
}

function fmt(n: number) { return "Rp " + Number(n).toLocaleString("id-ID"); }
function fmtDate(s: string) { return new Date(s).toLocaleDateString("id-ID", { day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" }); }

const ST: Record<string, { label: string; color: string; bg: string }> = {
  paid:      { label: "Lunas",     color: "#15803d", bg: "rgba(34,197,94,0.15)"  },
  pending:   { label: "Pending",   color: "#a16207", bg: "rgba(245,158,11,0.15)" },
  cancelled: { label: "Batal",     color: "#b91c1c", bg: "rgba(239,68,68,0.15)"  },
  refunded:  { label: "Refund",    color: "#475569", bg: "rgba(148,163,184,0.15)"},
  expired:   { label: "Kedaluwarsa", color: "#475569", bg: "rgba(100,116,139,0.15)"},
};

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [loadError, setLoadError] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const access = useAdminAccess();
  const { confirm, notify } = useNotifications();

  const load = useCallback(async (query = "") => {
    try {
      const response = await fetch(`/api/admin/bookings?search=${encodeURIComponent(query)}`, { cache: "no-store" });
      const j = await response.json();
      if (!response.ok || !j.success) throw new Error(j.message || "Gagal memuat booking.");
      setBookings(j.data);
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Gagal memuat booking.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the booking list from the API on mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const confirmPayment = async (booking: Booking) => {
    if (!await confirm(`Pastikan pembayaran ${fmt(booking.total_price)} untuk ${booking.booking_code} sudah diterima. Tandai lunas?`, {
      title: "Konfirmasi pembayaran manual", confirmLabel: "Ya, tandai lunas",
    })) return;
    setConfirming(booking.booking_code);
    try {
      const response = await fetch(`/api/admin/bookings/${encodeURIComponent(booking.booking_code)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "confirm_payment" }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal mengonfirmasi pembayaran.");
      notify(result.message, "success");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Gagal mengonfirmasi pembayaran.", "error");
    } finally {
      await load(search);
      setConfirming(null);
    }
  };

  const filtered = bookings.filter(b =>
    b.booking_code.includes(search.toUpperCase()) ||
    b.contact_name.toLowerCase().includes(search.toLowerCase()) ||
    b.from_city.toLowerCase().includes(search.toLowerCase()) ||
    b.to_city.toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = bookings.filter(b => b.payment_status === "paid").reduce((s, b) => s + Number(b.total_price), 0);

  return (
    <div style={{ padding: "2rem" }}>
      <div style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b" }}>🎫 Data Booking</h1>
          <p style={{ color: "#475569", fontSize: "0.875rem" }}>Total pendapatan: <b style={{ color: "#15803d" }}>{fmt(totalRevenue)}</b></p>
        </div>
        <form onSubmit={event => { event.preventDefault(); setLoading(true); void load(search); }} style={{ display: "flex", gap: "0.5rem" }}>
          <input type="text" placeholder="Cari kode, nama, kota..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 10, padding: "0.65rem 1rem", color: "#14223b", fontFamily: "inherit", fontSize: "0.875rem", outline: "none", width: 280 }} />
          <button type="submit" style={{ background: "#2563eb", border: 0, borderRadius: 10, padding: "0.65rem 1rem", color: "#fff", fontWeight: 700, cursor: "pointer" }}>Cari</button>
        </form>
      </div>

      <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.08)", borderRadius: 16, overflow: "hidden" }}>
        {loadError && <div role="alert" style={{ color: "#b91c1c", padding: "1rem" }}>{loadError} <button type="button" onClick={() => { setLoading(true); void load(search); }}>Coba lagi</button></div>}
        <div style={{ padding: "0.9rem 1.5rem", borderBottom: "1px solid rgba(15,23,42,0.07)", fontSize: "0.82rem", color: "#475569", fontWeight: 600 }}>
          {loading ? "Memuat..." : `${filtered.length} booking`}
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(15,23,42,0.07)" }}>
                {["Kode", "Pemesan", "Rute & Jadwal", "Tanggal Pesan", "Total", "Status", "Detail"].map(h => (
                  <th key={h} style={{ padding: "0.7rem 1rem", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#475569", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((b, i) => {
                const st = ST[b.payment_status] ?? ST.pending;
                return (
                  <tr key={b.booking_code} style={{ borderBottom: "1px solid rgba(15,23,42,0.05)", background: i % 2 === 0 ? "transparent" : "rgba(15,23,42,0.02)" }}>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontFamily: "monospace", fontWeight: 700, fontSize: "0.875rem", color: "#2563eb" }}>{b.booking_code}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>{b.contact_name}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontSize: "0.82rem", fontWeight: 700 }}>{b.from_city} → {b.to_city}</div>
                      <div style={{ fontSize: "0.75rem", color: "#475569" }}>{b.depart_date} · {b.departure_time}</div>
                      <div style={{ fontSize: "0.7rem", color: "#475569" }}>{b.operator_name}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem", fontSize: "0.8rem", color: "#475569", whiteSpace: "nowrap" }}>{fmtDate(b.booked_at)}</td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <div style={{ fontWeight: 700, color: "#15803d", fontSize: "0.875rem" }}>{fmt(b.total_price)}</div>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <span style={{ background: st.bg, color: st.color, borderRadius: 100, padding: "0.2rem 0.7rem", fontSize: "0.72rem", fontWeight: 700 }}>{st.label}</span>
                    </td>
                    <td style={{ padding: "0.75rem 1rem" }}>
                      <a href={`/?booking_code=${encodeURIComponent(b.booking_code)}`} target="_blank" rel="noopener noreferrer" style={{ background: "rgba(37,99,235,0.15)", border: "1px solid rgba(37,99,235,0.25)", borderRadius: 7, padding: "0.35rem 0.7rem", color: "#2563eb", fontWeight: 700, fontSize: "0.75rem", textDecoration: "none" }}>🔍</a>
                      {b.payment_status === "pending" && access?.permissions.includes("bookings.manage") && (
                        <button type="button" disabled={confirming !== null} onClick={() => void confirmPayment(b)} style={{ marginLeft: "0.5rem", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 7, padding: "0.35rem 0.7rem", color: "#15803d", fontWeight: 700, fontSize: "0.75rem", cursor: "pointer" }}>
                          {confirming === b.booking_code ? "Memproses..." : "Tandai Lunas"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={7} style={{ padding: "3rem", textAlign: "center", color: "#475569" }}>
                  <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>🎫</div>
                  Tidak ada data booking ditemukan.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
