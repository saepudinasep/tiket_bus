"use client";
import { Schedule } from "@/types";

interface Props {
  buses: (Schedule & { available_seats: number })[];
  pax: number;
  onSelect: (bus: Schedule & { available_seats: number }) => void;
}

function fmt(n: number) { return "Rp " + n.toLocaleString("id-ID"); }

export default function BusList({ buses, pax, onSelect }: Props) {
  if (!buses.length) return (
    <div style={{ textAlign: "center", padding: "3rem", color: "var(--muted-foreground)" }}>
      <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🚌</div>
      <div style={{ fontWeight: 600 }}>Tidak ada bus tersedia untuk rute ini</div>
      <div style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}>Coba ubah tanggal atau kota tujuan</div>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {buses.map((b) => {
        const avail = b.available_seats;
        const facilities: string[] = typeof b.facilities === "string" ? JSON.parse(b.facilities) : b.facilities;
        const canSelect = avail >= pax;
        return (
          <div key={b.id} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: "1.5rem", cursor: canSelect ? "pointer" : "default", transition: "all 0.2s", position: "relative", overflow: "hidden", opacity: canSelect ? 1 : 0.6 }}
            onClick={() => canSelect && onSelect(b)}
            onMouseEnter={e => { if (canSelect) { e.currentTarget.style.borderColor = "rgba(37,99,235,0.35)"; e.currentTarget.style.transform = "translateY(-2px)"; } }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = ""; }}>

            {/* Top: Operator + Price */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
                <div style={{ width: 44, height: 44, background: b.operator_bg, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem", flexShrink: 0 }}>{b.operator_icon}</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{b.operator_name}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", marginTop: 2 }}>{b.bus_class}</div>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "0.68rem", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Mulai dari</div>
                <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--orange)" }}>{fmt(b.price)}</div>
                <div style={{ fontSize: "0.68rem", color: "var(--muted-foreground)" }}>/ kursi</div>
              </div>
            </div>

            {/* Jam */}
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1rem" }}>
              <div>
                <div style={{ fontSize: "1.4rem", fontWeight: 800, letterSpacing: "-0.02em" }}>{b.departure_time}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", marginTop: 2 }}>{b.from_city}</div>
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ fontSize: "0.72rem", color: "var(--muted-foreground)", fontWeight: 600 }}>⏱ {b.duration_text}</div>
                <div style={{ width: "100%", height: 2, background: "var(--border)", position: "relative" }}>
                  <span style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "var(--navy)", padding: "0 4px", fontSize: "0.9rem" }}>🚌</span>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "1.4rem", fontWeight: 800, letterSpacing: "-0.02em" }}>{b.arrival_time}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", marginTop: 2 }}>{b.to_city}</div>
              </div>
            </div>

            {/* Bottom: tags + seats + button */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "1rem", borderTop: "1px solid var(--border)" }}>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {facilities.map(f => (
                  <span key={f} style={{ background: "rgba(15,23,42,0.06)", border: "1px solid var(--border)", borderRadius: 100, padding: "0.25rem 0.7rem", fontSize: "0.72rem", color: f === "AC" ? "#0369a1" : f === "WiFi" ? "#6d28d9" : "var(--muted-foreground)" }}>{f}</span>
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                <div style={{ fontSize: "0.82rem", color: "var(--muted-foreground)", fontWeight: 600 }}>
                  Sisa <span style={{ color: avail <= 5 ? "#b91c1c" : "var(--green)" }}>{avail}</span> kursi
                </div>
                <button disabled={!canSelect} style={{ background: "var(--orange)", border: "none", borderRadius: 10, padding: "0.55rem 1.3rem", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 700, cursor: canSelect ? "pointer" : "not-allowed", whiteSpace: "nowrap" }}>
                  {canSelect ? "Pilih →" : "Penuh"}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
