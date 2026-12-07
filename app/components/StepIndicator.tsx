"use client";

const STEPS = ["Pilih Bus", "Pilih Kursi", "Data Penumpang", "Konfirmasi"];

export default function StepIndicator({ current }: { current: number }) {
  return (
    <div className="step-indicator">
      <ol className="step-list" aria-label="Tahapan pemesanan">
        {STEPS.map((label, i) => {
          const step = i + 1;
          const isActive = step === current;
          const isDone = step < current;
          return (
            <li key={label} className="step-item" aria-current={isActive ? "step" : undefined}>
              <div className="step-content">
                <div className="step-number" aria-hidden="true" style={{
                  background: isDone ? "var(--green)" : isActive ? "var(--orange)" : "transparent",
                  border: isDone ? "2px solid var(--green)" : isActive ? "2px solid var(--orange)" : "2px solid var(--muted2)",
                  color: isDone || isActive ? "#fff" : "var(--muted-foreground)",
                }}>
                  {isDone ? "✓" : step}
                </div>
                <span className="step-label" style={{
                  color: isDone ? "var(--green)" : isActive ? "var(--orange)" : "var(--muted-foreground)",
                }}>{label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className="step-connector" aria-hidden="true" style={{ background: isDone ? "var(--green)" : "var(--border)" }} />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
