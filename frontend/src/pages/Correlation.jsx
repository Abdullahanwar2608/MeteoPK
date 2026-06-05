import { useState, useEffect } from "react";
import { ScatterChart, Scatter, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Line, ComposedChart } from "recharts";
import { API, CITIES, VARIABLES, VAR_LABELS } from "../utils/api";
import { PageHeader, Card, StatCard, Select, Loading, Grid, SectionTitle } from "../components/UI";

// Heatmap cell color based on correlation value
function corrColor(val) {
  if (val === 1) return "rgba(0, 212, 255, 0.8)";
  if (val > 0.7) return `rgba(0, 212, 255, ${val * 0.7})`;
  if (val > 0.3) return `rgba(81, 207, 102, ${val * 0.6})`;
  if (val > 0) return `rgba(255, 255, 255, ${val * 0.15})`;
  if (val > -0.3) return `rgba(255, 107, 107, ${Math.abs(val) * 0.2})`;
  return `rgba(255, 107, 107, ${Math.abs(val) * 0.6})`;
}

export default function Correlation() {
  const [city, setCity] = useState("Lahore");
  const [xVar, setXVar] = useState("humidity");
  const [yVar, setYVar] = useState("temperature");
  const [data, setData] = useState(null);

  useEffect(() => {
    setData(null);
    API.get("/correlation", { city, x_var: xVar, y_var: yVar }).then(setData);
  }, [city, xVar, yVar]);

  const varOptions = VARIABLES.map(v => ({ value: v, label: VAR_LABELS[v] }));

  return (
    <div style={{ padding: 32, maxWidth: 1400 }}>
      <PageHeader title="Correlation Analysis" subtitle="Pearson & Spearman correlation · Heatmap · Scatter plots" icon="🔗" />

      <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
        <Select label="City" value={city} onChange={setCity} options={CITIES} />
        <Select label="X Variable" value={xVar} onChange={setXVar} options={varOptions} />
        <Select label="Y Variable" value={yVar} onChange={setYVar} options={varOptions} />
      </div>

      {!data ? <Loading /> : (
        <>
          {/* Pearson/Spearman stats */}
          <Grid cols={4} gap={12} style={{ marginBottom: 20 }}>
            <StatCard label="Pearson r" value={data.pearson.r}
              color={Math.abs(data.pearson.r) > 0.5 ? "#51cf66" : Math.abs(data.pearson.r) > 0.3 ? "#ffd43b" : "#ff6b6b"}
              sub={data.pearson.p < 0.05 ? "Significant (p<0.05)" : "Not significant"} />
            <StatCard label="Pearson p-value" value={data.pearson.p} color="#000000"
              sub={data.pearson.p < 0.001 ? "p < 0.001 ★★★" : data.pearson.p < 0.05 ? "p < 0.05 ★" : "p > 0.05"} />
            <StatCard label="Spearman ρ" value={data.spearman.r}
              color={Math.abs(data.spearman.r) > 0.5 ? "#cc5de8" : "#ffd43b"}
              sub="Non-parametric" />
            <StatCard label="Spearman p-value" value={data.spearman.p} color="#ff922b"
              sub={data.spearman.p < 0.05 ? "Significant" : "Not significant"} />
          </Grid>

          <Grid cols={2} gap={16}>
            {/* Correlation Matrix Heatmap */}
            <Card glow>
              <SectionTitle>Correlation Matrix — {city}</SectionTitle>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th style={{ padding: "8px", color: "#546e7a", fontSize: 10 }}></th>
                      {VARIABLES.map(v => (
                        <th key={v} style={{ padding: "8px 4px", color: "#546e7a", fontSize: 10, textAlign: "center",
                          textTransform: "uppercase", letterSpacing: "0.5px", maxWidth: 60 }}>
                          {v.replace('_', '\n')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {VARIABLES.map((v1, i) => (
                      <tr key={v1}>
                        <td style={{ padding: "4px 8px", color: "#666666", fontSize: 10, textTransform: "uppercase",
                          letterSpacing: "0.5px", whiteSpace: "nowrap", fontWeight: 600 }}>
                          {v1.replace('_', ' ')}
                        </td>
                        {data.matrix[i].map((val, j) => (
                          <td key={j} style={{
                            padding: "10px 8px", textAlign: "center",
                            background: corrColor(val),
                            border: (v1 === xVar && VARIABLES[j] === yVar) || (v1 === yVar && VARIABLES[j] === xVar)
                              ? "2px solid #ffd43b" : "1px solid rgba(255,255,255,0.03)",
                            borderRadius: 4, cursor: "pointer",
                            fontWeight: Math.abs(val) > 0.5 ? 700 : 400,
                            color: Math.abs(val) > 0.3 ? "#fff" : "#546e7a",
                            fontSize: 12,
                          }}
                            onClick={() => {
                              if (i !== j) { setXVar(v1); setYVar(VARIABLES[j]); }
                            }}
                            title={`${v1} vs ${VARIABLES[j]}: ${val}`}
                          >
                            {val.toFixed(2)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: 12, fontSize: 11, color: "#37474f" }}>
                💡 Click any cell to update scatter plot · Yellow border = current selection
              </div>
            </Card>

            {/* Scatter Plot */}
            <Card>
              <SectionTitle>Scatter: {VAR_LABELS[xVar]} vs {VAR_LABELS[yVar]}</SectionTitle>
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart margin={{ top: 10, right: 20, left: -20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="x" name={VAR_LABELS[xVar]} tick={{ fill: "#666666", fontSize: 10 }}
                    axisLine={false} tickLine={false} label={{ value: VAR_LABELS[xVar], position: "insideBottom", fill: "#666666", fontSize: 11, offset: -5 }} />
                  <YAxis dataKey="y" name={VAR_LABELS[yVar]} tick={{ fill: "#666666", fontSize: 10 }}
                    axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000", fontSize: 12 }}
                    formatter={(v, n) => [v, n]} />
                  <Scatter data={data.scatter} fill="#000000" fillOpacity={0.4} />
                </ScatterChart>
              </ResponsiveContainer>

              {/* Interpretation */}
              <div style={{ marginTop: 12, padding: "10px 14px", background: "rgba(0,0,0,0.2)", borderRadius: 8, fontSize: 12 }}>
                <div style={{ color: "#666666", lineHeight: 1.6 }}>
                  <strong style={{ color: "#000000" }}>Interpretation: </strong>
                  {Math.abs(data.pearson.r) > 0.7 ? "Strong" : Math.abs(data.pearson.r) > 0.4 ? "Moderate" : "Weak"}
                  {" "}{data.pearson.r > 0 ? "positive" : "negative"}
                  {" "}correlation between {xVar.replace("_", " ")} and {yVar.replace("_", " ")}.
                  {data.pearson.p < 0.05 ? " This is statistically significant." : " This is not statistically significant."}
                </div>
              </div>
            </Card>
          </Grid>
        </>
      )}
    </div>
  );
}
