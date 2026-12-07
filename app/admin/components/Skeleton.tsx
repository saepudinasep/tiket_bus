// Skeleton loading components — tampil instan, tidak perlu fetch
export function SkeletonCard() {
  return (
    <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.07)", borderRadius: 16, padding: "1.2rem 1.4rem", overflow: "hidden" }}>
      <div className="skeleton" style={{ width: 44, height: 44, borderRadius: 12, marginBottom: "0.8rem" }} />
      <div className="skeleton" style={{ width: "60%", height: 28, borderRadius: 6, marginBottom: "0.4rem" }} />
      <div className="skeleton" style={{ width: "80%", height: 14, borderRadius: 6 }} />
      <style>{`
        .skeleton { background: linear-gradient(90deg, rgba(15,23,42,0.04) 25%, rgba(15,23,42,0.09) 50%, rgba(15,23,42,0.04) 75%);
          background-size: 200% 100%; animation: shimmer 1.4s infinite; }
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
      `}</style>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <tr style={{ borderBottom: "1px solid rgba(15,23,42,0.05)" }}>
      {[180, 120, 90, 100, 80].map((w, i) => (
        <td key={i} style={{ padding: "0.9rem 1.2rem" }}>
          <div className="skeleton" style={{ width: w, height: 14, borderRadius: 6 }} />
          {i === 0 && <div className="skeleton" style={{ width: w * 0.6, height: 11, borderRadius: 6, marginTop: 5 }} />}
        </td>
      ))}
      <style>{`
        .skeleton { background: linear-gradient(90deg, rgba(15,23,42,0.04) 25%, rgba(15,23,42,0.09) 50%, rgba(15,23,42,0.04) 75%);
          background-size: 200% 100%; animation: shimmer 1.4s infinite; }
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
      `}</style>
    </tr>
  );
}

export function SkeletonTablePage({ rows = 8, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div style={{ padding: "2rem" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <div className="skeleton" style={{ width: 200, height: 28, borderRadius: 8, marginBottom: 8 }} />
          <div className="skeleton" style={{ width: 280, height: 14, borderRadius: 6 }} />
        </div>
        <div className="skeleton" style={{ width: 140, height: 38, borderRadius: 10 }} />
      </div>
      {/* Filter bar */}
      <div className="skeleton" style={{ width: "100%", height: 48, borderRadius: 12, marginBottom: "1.2rem" }} />
      {/* Table */}
      <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.07)", borderRadius: 16, overflow: "hidden" }}>
        <div style={{ height: 46, background: "rgba(15,23,42,0.06)", borderBottom: "1px solid rgba(15,23,42,0.07)" }} />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: `repeat(${cols},1fr)`, borderBottom: "1px solid rgba(15,23,42,0.04)", padding: "0.9rem 1.2rem", gap: "1rem" }}>
            {Array.from({ length: cols }, (_, j) => (
              <div key={j} className="skeleton" style={{ height: j === 0 ? 28 : 14, borderRadius: 6 }} />
            ))}
          </div>
        ))}
      </div>
      <style>{`
        .skeleton { background: linear-gradient(90deg, rgba(15,23,42,0.04) 25%, rgba(15,23,42,0.09) 50%, rgba(15,23,42,0.04) 75%);
          background-size: 200% 100%; animation: shimmer 1.4s infinite; }
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
      `}</style>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div style={{ padding: "2rem" }}>
      <div className="skeleton" style={{ width: 200, height: 32, borderRadius: 8, marginBottom: 8 }} />
      <div className="skeleton" style={{ width: 300, height: 16, borderRadius: 6, marginBottom: "2rem" }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "1rem", marginBottom: "2rem" }}>
        {[1,2,3,4].map(i => <SkeletonCard key={i} />)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "1.5rem" }}>
        <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.07)", borderRadius: 16, padding: "1.5rem" }}>
          {[1,2,3,4,5,6].map(i => (
            <div key={i} style={{ display: "flex", gap: "0.8rem", marginBottom: "0.7rem" }}>
              <div className="skeleton" style={{ width: 160, height: 36, borderRadius: 8 }} />
              <div style={{ flex: 1 }}><div className="skeleton" style={{ width: "100%", height: 14, borderRadius: 6, marginBottom: 6 }} /><div className="skeleton" style={{ width: "60%", height: 11, borderRadius: 6 }} /></div>
            </div>
          ))}
        </div>
        <div style={{ background: "rgba(15,23,42,0.04)", border: "1px solid rgba(15,23,42,0.07)", borderRadius: 16, padding: "1.5rem" }}>
          {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ width: "100%", height: 14, borderRadius: 6, marginBottom: "1rem" }} />)}
        </div>
      </div>
      <style>{`
        .skeleton { background: linear-gradient(90deg, rgba(15,23,42,0.04) 25%, rgba(15,23,42,0.09) 50%, rgba(15,23,42,0.04) 75%);
          background-size: 200% 100%; animation: shimmer 1.4s infinite; }
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
      `}</style>
    </div>
  );
}
