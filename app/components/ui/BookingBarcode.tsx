"use client";
import { useEffect, useRef, useState } from "react";

interface Props {
  bookingCode: string;
  from: string;
  to: string;
  date: string;
  depTime: string;
  seats: string;
  passengerName: string; // penumpang pertama
}

export default function BookingBarcode({
  bookingCode, from, to, date, depTime, seats, passengerName,
}: Props) {
  const qrRef   = useRef<HTMLCanvasElement>(null);
  const [dataUrl, setDataUrl] = useState<string>("");
  const [copied, setCopied]   = useState(false);

  // Data yang di-encode di QR
  const qrPayload = JSON.stringify({
    code: bookingCode,
    from, to, date,
    dep: depTime,
    seats,
    pax: passengerName,
    ts: Date.now(),
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const QRCode = (await import("qrcode")).default;
        const url    = await QRCode.toDataURL(qrPayload, {
          width:           220,
          margin:          2,
          color: { dark: "#0f1b2d", light: "#f8fafc" },
          errorCorrectionLevel: "M",
        });
        if (!cancelled) setDataUrl(url);
      } catch (e) {
        console.error("QR generate error", e);
      }
    })();
    return () => { cancelled = true; };
  }, [qrPayload]);

  const copyCode = async () => {
    await navigator.clipboard.writeText(bookingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadQR = () => {
    if (!dataUrl) return;
    const a     = document.createElement("a");
    a.href      = dataUrl;
    a.download  = `tiket-${bookingCode}.png`;
    a.click();
  };

  return (
    <div style={{
      background: "var(--navy2)",
      border: "1px solid var(--border)",
      borderRadius: 20,
      padding: "1.5rem",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "1rem",
    }}>
      {/* Label */}
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--muted)", marginBottom: "0.3rem" }}>
          QR Code Tiket
        </div>
        <div style={{ fontSize: "0.8rem", color: "var(--muted)", maxWidth: 200, lineHeight: 1.4 }}>
          Tunjukkan QR ini kepada petugas saat boarding
        </div>
      </div>

      {/* QR Image */}
      <div style={{
        background: "#f8fafc",
        borderRadius: 16,
        padding: "0.8rem",
        border: "3px solid var(--orange)",
        position: "relative",
        boxShadow: "0 0 0 6px rgba(249,115,22,0.1)",
      }}>
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={`QR Tiket ${bookingCode}`}
            width={180}
            height={180}
            style={{ display: "block", borderRadius: 8 }}
          />
        ) : (
          <div style={{ width: 180, height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b", fontSize: "0.82rem" }}>
            Memuat QR...
          </div>
        )}
        {/* Overlay logo di tengah QR */}
        <div style={{
          position: "absolute",
          top: "50%", left: "50%",
          transform: "translate(-50%, -50%)",
          width: 36, height: 36,
          background: "var(--orange)",
          borderRadius: 8,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "1.1rem",
          border: "2px solid #f8fafc",
        }}>
          🚌
        </div>
      </div>

      {/* Kode booking */}
      <div style={{ textAlign: "center" }}>
        <div style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: "1.3rem",
          fontWeight: 700,
          color: "var(--orange)",
          letterSpacing: "0.12em",
          marginBottom: "0.3rem",
        }}>
          {bookingCode}
        </div>
        {/* Barcode visual (CSS bars) */}
        <BarcodeVisual code={bookingCode} />
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: "0.6rem", width: "100%" }}>
        <button
          onClick={copyCode}
          style={{
            flex: 1, padding: "0.55rem", border: "1px solid var(--border)",
            borderRadius: 10, background: copied ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.06)",
            color: copied ? "var(--green)" : "var(--muted)",
            fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer",
            transition: "all 0.2s",
          }}
        >
          {copied ? "✓ Disalin!" : "📋 Salin Kode"}
        </button>
        <button
          onClick={downloadQR}
          disabled={!dataUrl}
          style={{
            flex: 1, padding: "0.55rem", border: "1px solid rgba(249,115,22,0.3)",
            borderRadius: 10, background: "rgba(249,115,22,0.1)",
            color: "var(--orange)",
            fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600,
            cursor: dataUrl ? "pointer" : "not-allowed", transition: "all 0.2s",
          }}
        >
          💾 Simpan QR
        </button>
      </div>

      <canvas ref={qrRef} style={{ display: "none" }} />
    </div>
  );
}

// ---- Barcode visual dari karakter booking code ----
function BarcodeVisual({ code }: { code: string }) {
  // Generate bar widths dari hash karakter kode
  const bars = Array.from(code.replace(/-/g, "")).map((ch, i) => {
    const v  = ch.charCodeAt(0);
    const w  = (v % 3) + 1;          // lebar 1-3
    const gap = (i % 2 === 0) ? 1 : 2;
    return { w, gap, dark: v % 4 !== 0 };
  });

  return (
    <div style={{
      display: "flex",
      alignItems: "flex-end",
      gap: 0,
      height: 36,
      marginTop: "0.4rem",
      justifyContent: "center",
      overflow: "hidden",
    }}>
      {/* Guard bars kiri */}
      {[2, 1, 2].map((w, i) => (
        <div key={`gl-${i}`} style={{ width: w, height: i === 1 ? 28 : 36, background: i === 1 ? "transparent" : "var(--muted2)", marginRight: 1, borderRadius: 1 }} />
      ))}
      {bars.map((b, i) => (
        <div key={i} style={{ display: "flex", gap: b.gap, marginRight: b.gap }}>
          <div style={{ width: b.w, height: b.dark ? 32 : 24, background: b.dark ? "var(--text)" : "rgba(255,255,255,0.15)", borderRadius: 1 }} />
        </div>
      ))}
      {/* Guard bars kanan */}
      {[2, 1, 2].map((w, i) => (
        <div key={`gr-${i}`} style={{ width: w, height: i === 1 ? 28 : 36, background: i === 1 ? "transparent" : "var(--muted2)", marginLeft: 1, borderRadius: 1 }} />
      ))}
    </div>
  );
}
