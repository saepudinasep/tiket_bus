"use client";
import { useRouter, usePathname } from "next/navigation";
import { useState, useTransition } from "react";

interface Booking {
  id: number; booking_code: string; contact_name: string; contact_phone: string;
  contact_email: string; total_price: number; payment_status: string;
  payment_method: string; booked_at: string; paid_at: string | null;
  from_city: string; to_city: string; depart_date: string; departure_time: string;
  operator_name: string; bus_class: string; total_passengers: number;
}

interface Props {
  data: { bookings: Booking[]; total: number; page: number; totalPages: number };
  currentStatus: string;
  currentSearch: string;
}

function fmt(n: number) { return "Rp " + Number(n).toLocaleString("id-ID"); }
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const STATUS_STYLE: Record<string, { label: string; color: string; bg: string; border: string }> = {
  paid:      { label: "Lunas",   color: "#15803d", bg: "rgba(34,197,94,0.15)",   border: "rgba(34,197,94,0.3)"   },
  pending:   { label: "Pending", color: "#a16207", bg: "rgba(245,158,11,0.15)",  border: "rgba(245,158,11,0.3)"  },
  cancelled: { label: "Batal",   color: "#b91c1c", bg: "rgba(239,68,68,0.15)",   border: "rgba(239,68,68,0.3)"   },
  refunded:  { label: "Refund",  color: "#475569", bg: "rgba(148,163,184,0.15)", border: "rgba(148,163,184,0.3)" },
  expired:   { label: "Expired", color: "#475569", bg: "rgba(100,116,139,0.15)", border: "rgba(100,116,139,0.3)" },
};

export default function BookingsClient({ data, currentStatus, currentSearch }: Props) {
  const router   = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(currentSearch);

  const navigate = (params: Record<string, string>) => {
    const sp = new URLSearchParams({ status: currentStatus, search, ...params });
    startTransition(() => router.push(`${pathname}?${sp}`));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ search, page: "1" });
  };

  const inp: React.CSSProperties = {
    background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)",
    borderRadius: 10, padding: "0.55rem 0.9rem", color: "#14223b",
    fontFamily: "inherit", fontSize: "0.875rem", outline: "none",
  };

  return (
    <div style={{ padding: "2rem", opacity: isPending ? 0.6 : 1, transition: "opacity 0.2s" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.8rem", fontWeight: 700, color: "#14223b" }}>🎫 Data Booking</h1>
          <p style={{ color: "#475569", fontSize: "0.875rem" }}>Total {data.total.toLocaleString()} pemesanan ditemukan</p>
        </div>
        {isPending && <div style={{ fontSize: "0.82rem", color: "#2563eb", display: "flex", alignItems: "center", gap: "0.4rem" }}>⏳ Memuat...</div>}
      </div>

      {/* Filter bar */}
      <div style={{ display: "flex", gap: "0.8rem", marginBottom: "1.2rem", flexWrap: "wrap", alignItems: "center" }}>
        {/* Status filter */}
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {[["", "Semua"], ["paid","Lunas"], ["pending","Pending"], ["cancelled","Batal"], ["expired","Expired"]].map(([val, lbl]) => (
            <button key={val} onClick={() => navigate({ status: val, page: "1" })} style={{
              padding: "0.45rem 0.9rem", borderRadius: 8, border: `1px solid ${currentStatus === val ? "rgba(37,99,235,0.4)" : "rgba(15,23,42,0.1)"}`,
              background: currentStatus === val ? "rgba(37,99,235,0.15)" : "rgba(15,23,42,0.04)",
              color: currentStatus === val ? "#2563eb" : "#475569",
              fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer",
            }}>{lbl}</button>
          ))}
        </div>
        {/* Search */}
        <form onSubmit={handleSearch} style={{ display: "flex", gap: "0.5rem", marginLeft: "auto" }}>
          <input style={{ ...inp, width: 220 }} placeholder="Cari kode, nama, email..." value={search} onChange={e => setSearch(e.target.value)} />
          <button type="submit" style={{ ...inp, background: "#2563eb", border: "none", color: "#fff", fontWeight: 700, cursor: "pointer", padding: "0.55rem 1rem" }}>Cari</button>
        </form>
      </div>

      {/* Table */}
      <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.08)", borderRadius: 16, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
            <thead>
              <tr style={{ background: "rgba(15,23,42,0.05)", borderBottom: "1px solid rgba(15,23,42,0.08)" }}>
                {["Kode & Pemesan", "Rute", "Jadwal", "Penumpang", "Total", "Status", "Aksi"].map(h => (
                  <th key={h} style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#475569", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.bookings.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: "3rem", textAlign: "center", color: "#475569", fontSize: "0.875rem" }}>Tidak ada data booking</td></tr>
              ) : data.bookings.map((b, i) => {
                const st = STATUS_STYLE[b.payment_status] ?? STATUS_STYLE.pending;
                return (
                  <tr key={b.id} style={{ borderBottom: "1px solid rgba(15,23,42,0.05)", background: i % 2 === 0 ? "transparent" : "rgba(15,23,42,0.02)", transition: "background 0.15s" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "rgba(15,23,42,0.04)")}
                    onMouseLeave={e => (e.currentTarget.style.background = i % 2 === 0 ? "transparent" : "rgba(15,23,42,0.02)")}>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <div style={{ fontWeight: 700, fontSize: "0.875rem", color: "#2563eb" }}>{b.booking_code}</div>
                      <div style={{ fontSize: "0.75rem", color: "#475569", marginTop: 2 }}>{b.contact_name}</div>
                      <div style={{ fontSize: "0.72rem", color: "#475569" }}>{b.contact_phone}</div>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", fontSize: "0.82rem" }}>
                      <div style={{ fontWeight: 600 }}>{b.from_city} → {b.to_city}</div>
                      <div style={{ color: "#475569", marginTop: 2 }}>{b.operator_name}</div>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", fontSize: "0.82rem" }}>
                      <div style={{ fontWeight: 600 }}>{b.depart_date}</div>
                      <div style={{ color: "#475569" }}>{b.departure_time}</div>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", textAlign: "center" }}>
                      <span style={{ background: "rgba(167,139,250,0.15)", color: "#6d28d9", borderRadius: 100, padding: "0.2rem 0.7rem", fontSize: "0.78rem", fontWeight: 700 }}>
                        {b.total_passengers} org
                      </span>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", fontWeight: 700, color: "#15803d", fontSize: "0.875rem", whiteSpace: "nowrap" }}>
                      {fmt(b.total_price)}
                    </td>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <span style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}`, borderRadius: 100, padding: "0.2rem 0.65rem", fontSize: "0.72rem", fontWeight: 700, whiteSpace: "nowrap" }}>
                        {st.label}
                      </span>
                    </td>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <button onClick={() => window.open(`/api/admin/bookings/${b.booking_code}`, "_blank")} style={{ background: "rgba(56,189,248,0.15)", border: "1px solid rgba(56,189,248,0.3)", borderRadius: 7, padding: "0.3rem 0.7rem", color: "#0369a1", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>
                        Detail
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {data.totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", marginTop: "1.2rem" }}>
          <button disabled={data.page <= 1} onClick={() => navigate({ page: String(data.page - 1) })} style={{ padding: "0.45rem 0.9rem", background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 8, color: data.page <= 1 ? "#475569" : "#14223b", fontFamily: "inherit", fontSize: "0.82rem", cursor: data.page <= 1 ? "not-allowed" : "pointer" }}>← Prev</button>
          <span style={{ padding: "0.45rem 0.9rem", fontSize: "0.82rem", color: "#475569" }}>Hal {data.page} / {data.totalPages}</span>
          <button disabled={data.page >= data.totalPages} onClick={() => navigate({ page: String(data.page + 1) })} style={{ padding: "0.45rem 0.9rem", background: "rgba(15,23,42,0.07)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 8, color: data.page >= data.totalPages ? "#475569" : "#14223b", fontFamily: "inherit", fontSize: "0.82rem", cursor: data.page >= data.totalPages ? "not-allowed" : "pointer" }}>Next →</button>
        </div>
      )}
    </div>
  );
}
