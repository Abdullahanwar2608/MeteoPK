import { useState, useEffect } from "react";
import Overview     from "./pages/Overview";
import Descriptive  from "./pages/Descriptive";
import Distribution from "./pages/Distribution";
import Correlation  from "./pages/Correlation";
import Regression   from "./pages/Regression";
import Heatmap      from "./pages/Heatmap";
import AIForecast   from "./pages/AIForecast";
import { API }      from "./utils/api";

const NAV_ITEMS = [
  { id: "overview",     label: "Overview",      icon: "🌍" },
  { id: "descriptive",  label: "Descriptive",   icon: "📊" },
  { id: "distribution", label: "Distributions", icon: "🔔" },
  { id: "correlation",  label: "Correlation",   icon: "🔗" },
  { id: "regression",   label: "Regression",    icon: "📈" },
  { id: "heatmap",      label: "Heatmap",       icon: "🌡️" },
  { id: "ai_forecast",  label: "AI Forecast",   icon: "🤖", highlight: true },
];

export default function App() {
  const [page, setPage]     = useState("overview");
  const [health, setHealth] = useState(null);

  useEffect(() => {
    API.get("/health").then(d => setHealth(d)).catch(() => setHealth(null));
  }, []);

  const pages = {
    overview: Overview, descriptive: Descriptive, distribution: Distribution,
    correlation: Correlation, regression: Regression, heatmap: Heatmap,
    ai_forecast: AIForecast,
  };
  const PageComponent = pages[page];

  return (
    <div style={{ display: "flex", height: "100vh", background: "#ffffff",
      color: "#000000", fontFamily: "'Inter', sans-serif", overflow: "hidden" }}>

      {/* Sidebar */}
      <aside style={{
        width: 220, background: "#fafafa",
        borderRight: "1px solid #e0e0e0",
        display: "flex", flexDirection: "column", flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{ padding: "24px 20px 16px", borderBottom: "1px solid #e0e0e0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: "#000000",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, boxShadow: "0 0 10px rgba(0,0,0,0.1)",
            }}>🌦</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: "#000000", letterSpacing: "-0.5px" }}>MeteoPK</div>
              <div style={{ fontSize: 10, color: "#666666", letterSpacing: "1px", textTransform: "uppercase" }}>Climate Analytics</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "12px 12px" }}>
          {NAV_ITEMS.map(item => {
            const active = page === item.id;
            return (
              <button key={item.id} onClick={() => setPage(item.id)} style={{
                width: "100%", display: "flex", alignItems: "center", gap: 10,
                padding: "10px 12px", margin: "2px 0", borderRadius: 8, border: "none",
                cursor: "pointer", textAlign: "left", fontSize: 13, fontWeight: 500,
                background: active
                  ? "#000000"
                  : "transparent",
                color: active
                  ? "#ffffff"
                  : "#666666",
                borderLeft: active
                  ? `2px solid #000000`
                  : "2px solid transparent",
                transition: "all 0.2s",
              }}>
                <span style={{ fontSize: 16, filter: active ? "grayscale(100%) brightness(200%)" : "grayscale(100%)" }}>{item.icon}</span>
                {item.label}
                {item.highlight && (
                  <span style={{
                    marginLeft: "auto", fontSize: 9, background: active ? "#ffffff" : "#000000",
                    color: active ? "#000000" : "#ffffff", borderRadius: 4, padding: "2px 5px",
                    fontWeight: 700, letterSpacing: "0.5px",
                  }}>AI</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Status */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid #e0e0e0", fontSize: 11, color: "#666666" }}>
          {health ? (
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#000000" }} />
              <span style={{ color: "#333333" }}>{health.rows?.toLocaleString()} records</span>
            </div>
          ) : (
            <div style={{ color: "#000000", fontWeight: "bold" }}>⚠ Backend offline</div>
          )}
          <div style={{ marginTop: 4, color: "#999999" }}>Spring 2026 · NUCES FAST</div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, overflow: "auto", background: "#ffffff" }}>
        <PageComponent />
      </main>
    </div>
  );
}
