"use client";
import { useState, useEffect } from "react";
import { Schedule } from "@/types";

interface SeatData { total: number; taken: number[]; }
interface Props {
  schedule: Schedule & { available_seats: number };
  pax: number;
  selectedSeats: number[];
  onSeatsChange: (s: number[]) => void;
}

function fmt(n: number) { return "Rp " + n.toLocaleString("id-ID"); }

export default function SeatPicker({ schedule, pax, selectedSeats, onSeatsChange }: Props) {
  const [seatData, setSeatData] = useState<SeatData | null>(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    fetch(`/api/seats?schedule_id=${schedule.id}`)
      .then(r => r.json())
      .then(j => { setSeatData(j.data); setLoading(false); });
  }, [schedule.id]);

  const toggle = (n: number) => {
    if (seatData?.taken.includes(n)) return;
    const idx = selectedSeats.indexOf(n);
    if (idx > -1) {
      onSeatsChange(selectedSeats.filter(s => s !== n));
    } else if (selectedSeats.length < pax) {
      onSeatsChange([...selectedSeats, n]);
    }
  };

  const total = schedule.price * selectedSeats.length;

  if (loading) return (
    <div style={{ textAlign: "center", padding: "3rem", color: "var(--muted-foreground)" }}>⏳ Memuat kursi...</div>
  );

  const totalSeats = seatData?.total || 0;
  const rows = Math.ceil(totalSeats / 4);

  return (
    <div className="seat-picker">
      {/* Bus layout */}
      <div className="seat-picker-card" style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20 }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "0.8rem" }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{schedule.operator_name} — {schedule.bus_class}</div>
            <div style={{ fontSize: "0.82rem", color: "var(--muted-foreground)", marginTop: 2 }}>{schedule.from_city} → {schedule.to_city} · {schedule.departure_time}</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem 1rem", fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
            {([
              { bg: "rgba(15,23,42,0.05)", bd: "var(--border)",       label: "Tersedia" },
              { bg: "var(--orange)",          bd: "var(--orange)",        label: "Dipilih"  },
              { bg: "var(--navy3)",           bd: "transparent",          label: "Terisi"   },
            ] as const).map(({ bg, bd, label }) => (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 16, height: 16, borderRadius: 5, background: bg, border: `1px solid ${bd}` }} />
                {label}
              </div>
            ))}
          </div>
        </div>

        {/* Bus body */}
        <div className="seat-picker-layout" style={{ background: "var(--navy2)", borderRadius: 20, border: "2px solid var(--border)" }}>
          <div style={{ textAlign: "center", marginBottom: "1.2rem", paddingBottom: "1rem", borderBottom: "1px dashed var(--border)", fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
            🚦 Bagian Depan (Sopir)
          </div>
          {/* FIX: key prop di setiap row */}
          <div className="seat-picker-grid" style={{ display: "grid", gridTemplateColumns: "1fr 30px 1fr", gap: "0.4rem 0", alignItems: "center" }}>
            {Array.from({ length: rows }, (_, r) => {
              const leftSeats  = [r*4+1, r*4+2].filter(s => s <= totalSeats);
              const rightSeats = [r*4+3, r*4+4].filter(s => s <= totalSeats);
              return [
                // Kiri
                <div key={`left-${r}`} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem" }}>
                  {leftSeats.map(s => <SeatBtn key={s} num={s} taken={!!seatData?.taken.includes(s)} selected={selectedSeats.includes(s)} onClick={() => toggle(s)} />)}
                </div>,
                // Nomor baris (aisle)
                <div key={`aisle-${r}`} style={{ textAlign: "center", fontSize: "0.6rem", color: "var(--muted2)", lineHeight: "38px" }}>{r+1}</div>,
                // Kanan
                <div key={`right-${r}`} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem" }}>
                  {rightSeats.map(s => <SeatBtn key={s} num={s} taken={!!seatData?.taken.includes(s)} selected={selectedSeats.includes(s)} onClick={() => toggle(s)} />)}
                </div>,
              ];
            })}
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="seat-picker-card seat-picker-summary" style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20 }}>
        <div style={{ fontWeight: 800, fontSize: "1rem", marginBottom: "1.2rem" }}>📋 Ringkasan</div>
        {([
          ["Bus",          `${schedule.operator_name} (${schedule.bus_class})`],
          ["Rute",         `${schedule.from_city} → ${schedule.to_city}`],
          ["Tanggal",      schedule.depart_date],
          ["Jam",          `${schedule.departure_time} – ${schedule.arrival_time}`],
          ["Kursi Dipilih", selectedSeats.length ? `Kursi ${selectedSeats.join(", ")} (${selectedSeats.length})` : "Belum dipilih"],
        ] as [string, string][]).map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.8rem", fontSize: "0.87rem" }}>
            <span style={{ color: "var(--muted-foreground)" }}>{k}</span>
            <span style={{ fontWeight: 600, textAlign: "right", maxWidth: "55%" }}>{v}</span>
          </div>
        ))}
        <div style={{ borderTop: "1px dashed var(--border)", margin: "1rem 0" }} />
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: "1.05rem" }}>
          <span>Total</span>
          <span style={{ color: "var(--orange)", fontSize: "1.3rem" }}>{fmt(total)}</span>
        </div>
        <div style={{ marginTop: "0.5rem", fontSize: "0.75rem", color: "var(--muted-foreground)", textAlign: "right" }}>
          {selectedSeats.length < pax
            ? `Pilih ${pax - selectedSeats.length} kursi lagi`
            : "✅ Kursi sudah dipilih semua"}
        </div>
      </div>
    </div>
  );
}

// ---- Sub-komponen tombol kursi ----
function SeatBtn({ num, taken, selected, onClick }: { num: number; taken: boolean; selected: boolean; onClick: () => void }) {
  const bg     = selected ? "var(--orange)" : taken ? "var(--navy3)"              : "rgba(15,23,42,0.05)";
  const border = selected ? "var(--orange)" : taken ? "transparent"               : "var(--border)";
  const color  = selected ? "#fff"          : taken ? "var(--muted2)"             : "var(--muted-foreground)";

  return (
    <button
      type="button"
      className="seat-picker-seat"
      aria-label={`Kursi ${num}`}
      aria-pressed={selected}
      onClick={onClick}
      disabled={taken}
      style={{ borderRadius: 8, border: `1px solid ${border}`, background: bg, color, fontSize: "0.75rem", fontWeight: 700, cursor: taken ? "not-allowed" : "pointer", transition: "all 0.15s", opacity: taken ? 0.4 : 1, width: "100%" }}
      onMouseEnter={e => { if (!taken && !selected) { e.currentTarget.style.background = "rgba(37,99,235,0.2)"; e.currentTarget.style.borderColor = "rgba(37,99,235,0.5)"; e.currentTarget.style.color = "var(--orange)"; } }}
      onMouseLeave={e => { if (!taken && !selected) { e.currentTarget.style.background = bg; e.currentTarget.style.borderColor = border; e.currentTarget.style.color = color; } }}
    >
      {num}
    </button>
  );
}
