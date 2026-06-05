// components/UI.jsx — shared UI primitives

export function PageHeader({ title, subtitle, icon }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 28, filter: "grayscale(100%)" }}>{icon}</span>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#000000", letterSpacing: "-0.5px" }}>{title}</h1>
          <p style={{ margin: 0, fontSize: 13, color: "#666666", marginTop: 2 }}>{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

export function Card({ children, style = {}, glow = false }) {
  return (
    <div style={{
      background: "#ffffff",
      border: `1px solid ${glow ? "#000000" : "#e0e0e0"}`,
      borderRadius: 12, padding: 20,
      boxShadow: glow ? "0 4px 12px rgba(0,0,0,0.1)" : "0 1px 3px rgba(0,0,0,0.05)",
      ...style
    }}>
      {children}
    </div>
  );
}

export function StatCard({ label, value, unit = "", color = "#000000", sub = null }) {
  return (
    <div style={{
      background: "#ffffff",
      border: "1px solid #e0e0e0", borderRadius: 10, padding: "14px 16px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
    }}>
      <div style={{ fontSize: 11, color: "#666666", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 800, color: "#000000", letterSpacing: "-1px" }}>
        {value}<span style={{ fontSize: 13, fontWeight: 400, color: "#666666", marginLeft: 3 }}>{unit}</span>
      </div>
      {sub && <div style={{ fontSize: 11, color: "#999999", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

export function Select({ label, value, onChange, options }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {label && <label style={{ fontSize: 11, color: "#666666", textTransform: "uppercase", letterSpacing: "0.8px" }}>{label}</label>}
      <select value={value} onChange={e => onChange(e.target.value)} style={{
        background: "#ffffff", border: "1px solid #cccccc",
        borderRadius: 6, padding: "7px 10px", color: "#000000", fontSize: 13,
        cursor: "pointer", outline: "none", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.05)"
      }}>
        {options.map(o => (
          <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
        ))}
      </select>
    </div>
  );
}

export function Loading() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 200, flexDirection: "column", gap: 12 }}>
      <div style={{
        width: 36, height: 36, border: "3px solid #e0e0e0",
        borderTop: "3px solid #000000", borderRadius: "50%",
        animation: "spin 0.8s linear infinite",
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{ color: "#666666", fontSize: 13 }}>Loading data...</div>
    </div>
  );
}

export function SectionTitle({ children }) {
  return (
    <h3 style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 600, color: "#333333",
      textTransform: "uppercase", letterSpacing: "1px", borderBottom: "1px solid #e0e0e0",
      paddingBottom: 8 }}>{children}</h3>
  );
}

export function CIBadge({ low, high, label = "95% CI" }) {
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      background: "#f5f5f5", border: "1px solid #cccccc",
      borderRadius: 6, padding: "4px 10px", fontSize: 12,
    }}>
      <span style={{ color: "#666666" }}>{label}:</span>
      <span style={{ color: "#000000", fontWeight: 600 }}>[{low}, {high}]</span>
    </div>
  );
}

export function Grid({ cols = 2, gap = 16, children, style = {} }) {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gap, ...style
    }}>
      {children}
    </div>
  );
}