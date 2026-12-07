"use client";
import BookingBarcode from "./ui/BookingBarcode";

type ScheduleInfo = Record<string, string>;

interface Passenger {
  full_name: string;
  gender: string;
  nik: string;
  seat_number: number;
}

interface Props {
  bookingCode: string;
  data: {
    schedule: ScheduleInfo;
    passengers: Passenger[];
    total_price: number;
    discount_amount: number;
  };
  onReset: () => void;
}

function fmt(n: number) { return "Rp " + n.toLocaleString("id-ID"); }

export default function ConfirmationPage({ bookingCode, data, onReset }: Props) {
  const s        = data.schedule;
  const ps       = data.passengers;
  const total    = Number(data.total_price);
  const discount = Number(data.discount_amount);

  return (
    <div style={{ animation: "fadeUp 0.4s ease" }}>
      {/* Header sukses */}
      <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
        <div style={{ width: 72, height: 72, background: "rgba(34,197,94,0.15)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", margin: "0 auto 1rem" }}>✅</div>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.8rem", fontWeight: 700, color: "var(--text)", marginBottom: "0.3rem" }}>Pemesanan Berhasil!</h2>
        <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
          Dipesan: {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
        <div style={{ marginTop: "0.8rem", display: "inline-block", background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 8, padding: "0.35rem 0.9rem", fontSize: "0.8rem", color: "var(--green)", fontWeight: 600 }}>
          ✓ Pembayaran Berhasil
        </div>
      </div>

      {/* Layout: Tiket kiri | QR kanan */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 260px", gap: "1.5rem", alignItems: "start", marginBottom: "1.5rem" }}>

        {/* Tiket utama */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: "1.5rem" }}>
          {/* Kode booking */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.2rem", paddingBottom: "1rem", borderBottom: "1px solid var(--border)" }}>
            <div>
              <div style={{ fontSize: "0.68rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "0.3rem" }}>Kode Pemesanan</div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.6rem", fontWeight: 700, color: "var(--orange)", letterSpacing: "0.1em" }}>{bookingCode}</div>
            </div>
            <div style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 8, padding: "0.35rem 0.8rem", fontSize: "0.8rem", color: "var(--green)", fontWeight: 700 }}>
              ✓ Aktif
            </div>
          </div>

          {/* Info bus */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", marginBottom: "1.2rem" }}>
            <div style={{ fontSize: "1.5rem" }}>{s.operator_icon || "🚌"}</div>
            <div>
              <div style={{ fontWeight: 700 }}>{s.operator_name}</div>
              <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{s.bus_class}</div>
            </div>
            <div style={{ marginLeft: "auto", fontSize: "0.82rem", color: "var(--muted)", fontWeight: 600 }}>
              {s.depart_date}
            </div>
          </div>

          {/* Rute & waktu */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.2rem", padding: "1rem", background: "var(--navy2)", borderRadius: 14 }}>
            <div>
              <div style={{ fontSize: "1.8rem", fontWeight: 800, letterSpacing: "-0.02em" }}>{s.departure_time}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: 2 }}>{s.from_city}</div>
            </div>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: "0.7rem", color: "var(--muted)", marginBottom: 4 }}>{s.duration_text}</div>
              <div style={{ fontSize: "1.1rem" }}>——🚌——</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "1.8rem", fontWeight: 800, letterSpacing: "-0.02em" }}>{s.arrival_time}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: 2 }}>{s.to_city}</div>
            </div>
          </div>

          {/* Detail grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", paddingTop: "1rem", borderTop: "1px dashed var(--border)" }}>
            {([
              ["Kursi",      ps.map(p => p.seat_number).join(", ")],
              ["Penumpang",  `${ps.length} orang`],
              ["Total Bayar", fmt(total)],
            ] as [string, string][]).map(([lbl, val]) => (
              <div key={lbl}>
                <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)", marginBottom: 4, fontWeight: 700 }}>{lbl}</div>
                <div style={{ fontSize: "0.92rem", fontWeight: 700, color: lbl === "Total Bayar" ? "var(--orange)" : "var(--text)" }}>{val}</div>
              </div>
            ))}
          </div>

          {discount > 0 && (
            <div style={{ marginTop: "0.8rem", paddingTop: "0.8rem", borderTop: "1px dashed var(--border)", fontSize: "0.8rem", color: "var(--green)" }}>
              🎉 Hemat {fmt(discount)} dari kode promo!
            </div>
          )}
        </div>

        {/* QR Code */}
        <BookingBarcode
          bookingCode={bookingCode}
          from={s.from_city}
          to={s.to_city}
          date={s.depart_date}
          depTime={s.departure_time}
          seats={ps.map(p => p.seat_number).join(",")}
          passengerName={ps[0]?.full_name || ""}
        />
      </div>

      {/* Daftar Penumpang */}
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: "1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          👤 Data Penumpang
          <span style={{ background: "var(--orange-soft)", color: "var(--orange)", border: "1px solid rgba(249,115,22,0.25)", borderRadius: 100, padding: "0.15rem 0.6rem", fontSize: "0.72rem", fontWeight: 700 }}>
            {ps.length} orang
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          {ps.map((p, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "0.8rem", background: "var(--navy2)", borderRadius: 12, padding: "0.8rem 1rem" }}>
              <div style={{ width: 36, height: 36, background: "var(--orange-soft)", border: "1px solid rgba(249,115,22,0.3)", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", fontWeight: 800, color: "var(--orange)", flexShrink: 0 }}>
                {p.seat_number}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{p.full_name}</div>
                <div style={{ fontSize: "0.74rem", color: "var(--muted)", marginTop: 2 }}>{p.gender} · NIK: {p.nik}</div>
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--green)", fontWeight: 700 }}>✓ Terkonfirmasi</div>
            </div>
          ))}
        </div>
      </div>

      {/* Aksi */}
      <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
        <button onClick={() => window.print()} style={{ padding: "0.75rem 2rem", background: "var(--orange)", border: "none", borderRadius: 12, color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}
          onMouseEnter={e => (e.currentTarget.style.background = "var(--orange2)")}
          onMouseLeave={e => (e.currentTarget.style.background = "var(--orange)")}>
          🖨️ Cetak Tiket
        </button>
        <button onClick={onReset} style={{ padding: "0.75rem 2rem", background: "rgba(255,255,255,0.07)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--text)", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, cursor: "pointer", transition: "all 0.2s" }}
          onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.12)")}
          onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.07)")}>
          ← Pesan Tiket Lagi
        </button>
      </div>

      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
        @media(max-width:680px) {
          div[style*="grid-template-columns: 1fr 260px"] { grid-template-columns: 1fr !important; }
          div[style*="grid-template-columns: repeat(3"] { grid-template-columns: 1fr 1fr !important; }
        }
        @media print {
          nav, footer, button { display: none !important; }
          body { background: #fff !important; color: #000 !important; }
        }
      `}</style>
    </div>
  );
}
