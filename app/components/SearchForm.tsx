"use client";
import { useState, useEffect } from "react";
import { Schedule } from "@/types";

interface SearchMeta { from: string; to: string; date: string; pax: number; }
interface Props {
  onResults: (data: (Schedule & { available_seats: number })[], meta: SearchMeta) => void;
}

export default function SearchForm({ onResults }: Props) {
  const [from, setFrom]     = useState("Jakarta");
  const [to, setTo]         = useState("Bandung");
  const [date, setDate]     = useState("");        // kosong dulu — diisi setelah mount
  const [minDate, setMinDate] = useState("");
  const [pax, setPax]       = useState(1);
  const [loading, setLoading] = useState(false);

  // Hanya dijalankan di browser (bukan SSR) → tidak akan mismatch
  useEffect(() => {
    const today    = new Date().toISOString().split("T")[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
    setMinDate(today);
    setDate(tomorrow);
  }, []);

  const swap = () => { setFrom(to); setTo(from); };

  const search = async () => {
    if (!from || !to || !date) return;
    setLoading(true);
    try {
      const res  = await fetch(
        `/api/buses?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}&pax=${pax}`
      );
      const json = await res.json();
      onResults(json.data || [], { from, to, date, pax });
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    background: "rgba(255,255,255,0.07)",
    border: "1px solid var(--border)",
    borderRadius: 14, padding: "0.7rem 1rem",
    color: "var(--text)", fontFamily: "inherit",
    fontSize: "0.95rem", fontWeight: 500,
    outline: "none", width: "100%",
    transition: "border-color 0.2s",
  };

  const labelStyle: React.CSSProperties = {
    fontSize: "0.72rem", fontWeight: 700,
    textTransform: "uppercase", letterSpacing: "0.08em",
    color: "var(--muted)",
  };

  const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) =>
    (e.target.style.borderColor = "rgba(249,115,22,0.5)");
  const onBlur  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) =>
    (e.target.style.borderColor = "var(--border)");

  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: "2rem" }}>
      {/* Promo banner */}
      <div style={{ background: "rgba(249,115,22,0.08)", border: "1px solid rgba(249,115,22,0.2)", borderRadius: 14, padding: "0.9rem 1.2rem", display: "flex", gap: "0.8rem", alignItems: "center", marginBottom: "1.5rem" }}>
        <span style={{ fontSize: "1.5rem" }}>🎉</span>
        <div>
          <div style={{ fontWeight: 700, color: "var(--orange2)", fontSize: "0.9rem" }}>Diskon 20% akhir pekan!</div>
          <div style={{ color: "var(--muted)", fontSize: "0.78rem" }}>
            Gunakan kode <b style={{ color: "var(--text)" }}>WCTV20</b> saat checkout
          </div>
        </div>
      </div>

      {/* Kota asal / tujuan */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: "1rem", alignItems: "end", marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <label style={labelStyle}>Kota Asal</label>
          <input
            style={inputStyle} value={from}
            onChange={e => setFrom(e.target.value)}
            placeholder="Cth: Jakarta"
            onFocus={onFocus} onBlur={onBlur}
          />
        </div>
        <button
          onClick={swap}
          style={{ width: 44, height: 44, background: "var(--orange-soft)", border: "1px solid rgba(249,115,22,0.3)", borderRadius: 12, cursor: "pointer", fontSize: "1.2rem", transition: "all 0.2s", alignSelf: "end", marginBottom: 2 }}
          onMouseEnter={e => { e.currentTarget.style.background = "var(--orange)"; e.currentTarget.style.transform = "rotate(180deg)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "var(--orange-soft)"; e.currentTarget.style.transform = ""; }}
        >⇄</button>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <label style={labelStyle}>Kota Tujuan</label>
          <input
            style={inputStyle} value={to}
            onChange={e => setTo(e.target.value)}
            placeholder="Cth: Bandung"
            onFocus={onFocus} onBlur={onBlur}
          />
        </div>
      </div>

      {/* Tanggal, pax, kelas */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <label style={labelStyle}>Tanggal Berangkat</label>
          <input
            type="date" style={inputStyle}
            value={date} min={minDate}
            onChange={e => setDate(e.target.value)}
            onFocus={onFocus} onBlur={onBlur}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <label style={labelStyle}>Penumpang</label>
          <select style={inputStyle} value={pax} onChange={e => setPax(Number(e.target.value))} onFocus={onFocus} onBlur={onBlur}>
            {[1,2,3,4].map(n => <option key={n} value={n}>{n} Penumpang</option>)}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <label style={labelStyle}>Kelas Bus</label>
          <select style={inputStyle} onFocus={onFocus} onBlur={onBlur}>
            <option value="">Semua Kelas</option>
            {["Ekonomi","Ekonomi AC","Eksekutif","VIP","VIP Sleeper"].map(c => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        onClick={search} disabled={loading || !date}
        style={{ width: "100%", padding: "0.9rem", background: "var(--orange)", border: "none", borderRadius: 14, color: "#fff", fontFamily: "inherit", fontSize: "1rem", fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, transition: "all 0.2s" }}
        onMouseEnter={e => { if (!loading) { e.currentTarget.style.background = "var(--orange2)"; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(249,115,22,0.3)"; } }}
        onMouseLeave={e => { e.currentTarget.style.background = "var(--orange)"; e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}
      >
        {loading ? "⏳ Mencari bus..." : "🔍 Cari Bus"}
      </button>
    </div>
  );
}
