"use client";
import { useState, useEffect, useRef } from "react";
import { Schedule } from "@/types";

interface SearchMeta { from: string; to: string; date: string; pax: number; }
interface Props {
  onResults: (data: (Schedule & { available_seats: number })[], meta: SearchMeta) => void;
}

function CityInput({ id, label, value, onChange, cities, citiesLoading, citiesError, inputStyle, labelStyle }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  cities: string[];
  citiesLoading: boolean;
  citiesError: string;
  inputStyle: React.CSSProperties;
  labelStyle: React.CSSProperties;
}) {
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(true);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);
  const matches = showAll ? cities : cities.filter(city => city.toLocaleLowerCase().includes(value.trim().toLocaleLowerCase()));
  const activeCity = open && activeIndex >= 0 ? matches[activeIndex] : undefined;

  useEffect(() => {
    if (activeCity) listRef.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeCity, activeIndex]);

  const selectCity = (city: string) => {
    onChange(city);
    setOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", position: "relative", minWidth: 0 }}>
      <label htmlFor={id} style={labelStyle}>{label}</label>
      <input
        id={id} role="combobox" aria-autocomplete="list" aria-expanded={open}
        aria-controls={`${id}-list`} aria-activedescendant={activeCity ? `${id}-option-${activeIndex}` : undefined}
        autoComplete="off" style={inputStyle} value={value}
        placeholder={`Pilih ${label.toLowerCase()}`}
        onChange={e => { onChange(e.target.value); setShowAll(false); setActiveIndex(-1); setOpen(true); }}
        onFocus={e => { e.currentTarget.style.borderColor = "rgba(37,99,235,0.5)"; setShowAll(true); setActiveIndex(-1); setOpen(true); }}
        onBlur={e => { e.currentTarget.style.borderColor = "var(--border)"; setOpen(false); }}
        onKeyDown={e => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) { setShowAll(true); setOpen(true); setActiveIndex(-1); return; }
            if (matches.length) setActiveIndex(index => e.key === "ArrowDown"
              ? Math.min(index + 1, matches.length - 1)
              : index <= 0 ? 0 : index - 1);
          } else if (e.key === "Enter" && activeCity) {
            e.preventDefault();
            selectCity(activeCity);
          } else if (e.key === "Escape") {
            setOpen(false);
            setActiveIndex(-1);
          }
        }}
      />
      {open && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 10, marginTop: 4, background: "var(--navy2)", border: "1px solid var(--border)", borderRadius: 12, boxShadow: "0 8px 20px rgba(0,0,0,0.25)", overflow: "hidden" }}>
          <ul id={`${id}-list`} ref={listRef} role="listbox" aria-label={label} style={{ maxHeight: 220, overflowY: "auto", listStyle: "none", padding: 0, margin: 0 }}>
            {matches.map((city, index) => (
              <li
                key={city} id={`${id}-option-${index}`} role="option" aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={e => e.preventDefault()}
                onClick={() => selectCity(city)}
                style={{ padding: "0.7rem 1rem", color: "var(--text)", background: index === activeIndex ? "var(--orange-soft)" : "transparent", cursor: "pointer" }}
              >
                {city}
              </li>
            ))}
          </ul>
          {matches.length === 0 && <div style={{ padding: "0.7rem 1rem", color: "var(--muted-foreground)", fontSize: "0.85rem" }}>
            {citiesLoading ? "Memuat daftar kota..." : citiesError ? "Daftar kota tidak tersedia" : "Tidak ada kota ditemukan"}
          </div>}
        </div>
      )}
    </div>
  );
}

export default function SearchForm({ onResults }: Props) {
  const [from, setFrom]     = useState("Jakarta");
  const [to, setTo]         = useState("Bandung");
  const [date, setDate]     = useState("");        // kosong dulu — diisi setelah mount
  const [minDate, setMinDate] = useState("");
  const [pax, setPax]       = useState(1);
  const [loading, setLoading] = useState(false);
  const [cities, setCities] = useState<{ from: string[]; to: string[] }>({ from: [], to: [] });
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [citiesError, setCitiesError] = useState("");
  const [citiesRetry, setCitiesRetry] = useState(0);
  const [promo, setPromo] = useState<{ code: string; discount_pct: number } | null>(null);
  const [promoError, setPromoError] = useState("");
  const [promoRetry, setPromoRetry] = useState(0);

  // Hanya dijalankan di browser (bukan SSR) → tidak akan mismatch
  useEffect(() => {
    const today    = new Date().toISOString().split("T")[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
    setMinDate(today);
    setDate(tomorrow);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/cities", { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message || "Gagal memuat daftar kota");
        setCities(json.data);
        setCitiesError("");
        setCitiesLoading(false);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setCitiesError(error instanceof Error ? error.message : "Gagal memuat daftar kota");
          setCitiesLoading(false);
        }
      });
    return () => controller.abort();
  }, [citiesRetry]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/promo", { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message || "Gagal memuat promo");
        setPromo(json.data);
        setPromoError("");
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setPromoError(error instanceof Error ? error.message : "Gagal memuat promo");
        }
      });
    return () => controller.abort();
  }, [promoRetry]);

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
    background: "rgba(15,23,42,0.07)",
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
    color: "var(--muted-foreground)",
  };

  const optionStyle: React.CSSProperties = { background: "var(--navy2)", color: "var(--text)" };

  const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) =>
    (e.target.style.borderColor = "rgba(37,99,235,0.5)");
  const onBlur  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) =>
    (e.target.style.borderColor = "var(--border)");

  return (
    <div className="search-card" style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: "1.5rem 2rem" }}>
      {promo && !promoError && <div style={{ background: "rgba(37,99,235,0.08)", border: "1px solid rgba(37,99,235,0.2)", borderRadius: 14, padding: "0.9rem 1.2rem", display: "flex", gap: "0.8rem", alignItems: "center", marginBottom: "1.5rem" }}>
        <span style={{ fontSize: "1.5rem" }}>🎉</span>
        <div>
          <div style={{ fontWeight: 700, color: "var(--orange2)", fontSize: "0.9rem" }}>Diskon {promo.discount_pct}% untuk perjalanan Anda!</div>
          <div style={{ color: "var(--muted-foreground)", fontSize: "0.78rem" }}>
            Gunakan kode <b style={{ color: "var(--text)" }}>{promo.code}</b> saat checkout
          </div>
        </div>
      </div>}
      {promoError && <div role="alert" style={{ color: "#b91c1c", fontSize: "0.85rem", marginBottom: "1.5rem" }}>
        {promoError}.{" "}
        <button type="button" onClick={() => setPromoRetry(value => value + 1)} style={{ color: "inherit", textDecoration: "underline", cursor: "pointer", background: "none", border: 0, font: "inherit" }}>Coba lagi</button>
      </div>}

      {/* Kota asal / tujuan */}
      <div className="search-cities" style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: "1rem", alignItems: "end", marginBottom: "1rem" }}>
        <CityInput id="search-from" label="Kota Asal" value={from} onChange={setFrom} cities={cities.from} citiesLoading={citiesLoading} citiesError={citiesError} inputStyle={inputStyle} labelStyle={labelStyle} />
        <button
          onClick={swap}
          style={{ width: 44, height: 44, background: "var(--orange-soft)", border: "1px solid rgba(37,99,235,0.3)", borderRadius: 12, cursor: "pointer", fontSize: "1.2rem", transition: "all 0.2s", alignSelf: "end", marginBottom: 2 }}
          onMouseEnter={e => { e.currentTarget.style.background = "var(--orange)"; e.currentTarget.style.transform = "rotate(180deg)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "var(--orange-soft)"; e.currentTarget.style.transform = ""; }}
        >⇄</button>
        <CityInput id="search-to" label="Kota Tujuan" value={to} onChange={setTo} cities={cities.to} citiesLoading={citiesLoading} citiesError={citiesError} inputStyle={inputStyle} labelStyle={labelStyle} />
      </div>
      {citiesError && (
        <div role="alert" style={{ color: "#b91c1c", fontSize: "0.85rem", marginBottom: "1rem" }}>
          {citiesError}.{" "}
          <button type="button" onClick={() => { setCitiesLoading(true); setCitiesError(""); setCitiesRetry(value => value + 1); }} style={{ color: "inherit", textDecoration: "underline", cursor: "pointer", background: "none", border: 0, font: "inherit" }}>
            Coba lagi
          </button>
        </div>
      )}

      {/* Tanggal, pax, kelas */}
      <div className="search-details" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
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
          <label htmlFor="search-pax" style={labelStyle}>Penumpang</label>
          <select id="search-pax" style={{ ...inputStyle, colorScheme: "light" }} value={pax} onChange={e => setPax(Number(e.target.value))} onFocus={onFocus} onBlur={onBlur}>
            {[1,2,3,4].map(n => <option key={n} value={n} style={optionStyle}>{n} Penumpang</option>)}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <label htmlFor="search-class" style={labelStyle}>Kelas Bus</label>
          <select id="search-class" style={{ ...inputStyle, colorScheme: "light" }} onFocus={onFocus} onBlur={onBlur}>
            <option value="" style={optionStyle}>Semua Kelas</option>
            {["Ekonomi","Ekonomi AC","Eksekutif","VIP","VIP Sleeper"].map(c => (
              <option key={c} style={optionStyle}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        onClick={search} disabled={loading || !date}
        style={{ width: "100%", padding: "0.9rem", background: "var(--orange)", border: "none", borderRadius: 14, color: "#fff", fontFamily: "inherit", fontSize: "1rem", fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, transition: "all 0.2s" }}
        onMouseEnter={e => { if (!loading) { e.currentTarget.style.background = "var(--orange2)"; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(37,99,235,0.3)"; } }}
        onMouseLeave={e => { e.currentTarget.style.background = "var(--orange)"; e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}
      >
        {loading ? "⏳ Mencari bus..." : "🔍 Cari Bus"}
      </button>
    </div>
  );
}
