"use client";

const STEPS = ["Pilih Bus", "Pilih Kursi", "Data Penumpang", "Konfirmasi"];

export default function StepIndicator({ current }: { current: number }) {
  return (
    <div style={{ background: "var(--navy2)", borderBottom: "1px solid var(--border)", padding: "0 2rem" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", display: "flex", alignItems: "center", padding: "1rem 0" }}>
        {STEPS.map((label, i) => {
          const step = i + 1;
          const isActive = step === current;
          const isDone = step < current;
          return (
            <div key={label} style={{ display: "flex", alignItems: "center", flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <div style={{
                  width: 30, height: 30, borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "0.8rem", fontWeight: 700, flexShrink: 0,
                  background: isDone ? "var(--green)" : isActive ? "var(--orange)" : "transparent",
                  border: isDone ? "2px solid var(--green)" : isActive ? "2px solid var(--orange)" : "2px solid var(--muted2)",
                  color: isDone || isActive ? "#fff" : "var(--muted)",
                  transition: "all 0.3s",
                }}>
                  {isDone ? "✓" : step}
                </div>
                <span style={{
                  fontSize: "0.8rem", fontWeight: 600, whiteSpace: "nowrap",
                  color: isDone ? "var(--green)" : isActive ? "var(--orange)" : "var(--muted)",
                  transition: "color 0.3s",
                }}>{label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div style={{ flex: 1, height: 2, margin: "0 0.5rem", background: isDone ? "var(--green)" : "var(--border)", transition: "background 0.3s" }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
