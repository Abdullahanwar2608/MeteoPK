import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LineChart, Line, ReferenceLine, ErrorBar } from "recharts";
import { API, CITIES, VARIABLES, VAR_LABELS, SEASON_COLORS, MONTH_LABELS } from "../utils/api";
import { PageHeader, Card, StatCard, Select, Loading, Grid, SectionTitle, CIBadge } from "../components/UI";

export default function Descriptive() {
  const [city, setCity] = useState("Lahore");
  const [variable, setVariable] = useState("temperature");
  const [data, setData] = useState(null);
  const [allData, setAllData] = useState(null);

  useEffect(() => {
    setData(null);
    API.get("/descriptive", { city, variable }).then(setData);
    API.get("/all_descriptive", { variable }).then(setAllData);
  }, [city, variable]);

  const s = data?.stats;

  return (
    <div style={{ padding: 32, maxWidth: 1400 }}>
      <PageHeader title="Descriptive Statistics" subtitle="Central tendency, spread, confidence intervals & seasonal breakdown" icon="📊" />

      <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
        <Select label="City" value={city} onChange={setCity} options={CITIES} />
        <Select label="Variable" value={variable} onChange={setVariable} options={VARIABLES.map(v => ({ value: v, label: VAR_LABELS[v] }))} />
      </div>

      {!data ? <Loading /> : (
        <>
          {/* Main stats grid */}
          <Grid cols={5} gap={10} style={{ marginBottom: 20 }}>
            <StatCard label="Mean" value={s.mean} unit={variable === "temperature" ? "°C" : ""} color="#000000" sub={`Median: ${s.median}`} />
            <StatCard label="Std Dev" value={s.std} color="#333333" sub={`Variance: ${s.variance}`} />
            <StatCard label="Range" value={s.range} color="#999999" sub={`Min ${s.min} → Max ${s.max}`} />
            <StatCard label="IQR" value={s.iqr} color="#51cf66" sub={`Q1: ${s.q1}  Q3: ${s.q3}`} />
            <StatCard label="C.V." value={`${s.cv}%`} color="#666666" sub={`Skew: ${s.skewness}`} />
          </Grid>

          {/* CI Badge */}
          <div style={{ marginBottom: 20 }}>
            <CIBadge low={s.ci_95_low} high={s.ci_95_high} />
            <span style={{ marginLeft: 12, fontSize: 12, color: "#546e7a" }}>
              Kurtosis: {s.kurtosis} · n = {s.count.toLocaleString()}
            </span>
          </div>

          <Grid cols={2} gap={16} style={{ marginBottom: 20 }}>
            {/* Monthly trend */}
            <Card>
              <SectionTitle>Monthly Average — {city}</SectionTitle>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={data.monthly} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="month" tickFormatter={m => MONTH_LABELS[m - 1]} tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000" }}
                    labelFormatter={m => MONTH_LABELS[m - 1]} />
                  <ReferenceLine y={s.mean} stroke="#000000" strokeDasharray="5 5" label={{ value: "Mean", fill: "#00d4ff", fontSize: 10 }} />
                  <Line type="monotone" dataKey="value" stroke="#000000" strokeWidth={2} dot={{ fill: "#00d4ff", r: 3 }} name={VAR_LABELS[variable]} />
                </LineChart>
              </ResponsiveContainer>
            </Card>

            {/* Seasonal breakdown */}
            <Card>
              <SectionTitle>Seasonal Means + 95% CI</SectionTitle>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.seasonal.map(s => ({
                  ...s,
                  ci_range: [s.ci_low, s.ci_high],
                }))} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="season" tick={{ fill: "#666666", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000" }}
                    formatter={(v, n) => [v, n === "mean" ? "Mean" : n]} />
                  <Bar dataKey="mean" name="Mean" radius={[4, 4, 0, 0]}
                    fill="url(#seasonGrad)"
                  />
                  <defs>
                    <linearGradient id="seasonGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#000000" />
                      <stop offset="100%" stopColor="#999999" stopOpacity={0.6} />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
              {/* CI table */}
              <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                {data.seasonal.map(s => (
                  <div key={s.season} style={{
                    background: "rgba(0,0,0,0.2)", borderRadius: 6, padding: "6px 10px",
                    fontSize: 11, border: `1px solid ${SEASON_COLORS[s.season]}40`
                  }}>
                    <div style={{ color: SEASON_COLORS[s.season], fontWeight: 600 }}>{s.season}</div>
                    <div style={{ color: "#666666" }}>{s.ci_low} – {s.ci_high}</div>
                  </div>
                ))}
              </div>
            </Card>
          </Grid>

          {/* All-cities comparison table */}
          {allData && (
            <Card>
              <SectionTitle>All Cities Comparison — {VAR_LABELS[variable]}</SectionTitle>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                      {["City","Mean","Median","Std","Min","Max","IQR","Skew","CI Low","CI High"].map(h => (
                        <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: "#546e7a", fontWeight: 600, letterSpacing: "0.5px", textTransform: "uppercase", fontSize: 10 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allData.map((row, i) => (
                      <tr key={row.city} style={{
                        background: i % 2 === 0 ? "#f5f5f5" : "transparent",
                        borderBottom: "1px solid #e0e0e0",
                      }}>
                        <td style={{ padding: "7px 12px", color: "#00d4ff", fontWeight: 600 }}>{row.city}</td>
                        <td style={{ padding: "7px 12px", color: "#000000" }}>{row.mean}</td>
                        <td style={{ padding: "7px 12px", color: "#666666" }}>{row.median}</td>
                        <td style={{ padding: "7px 12px", color: "#666666" }}>{row.std}</td>
                        <td style={{ padding: "7px 12px", color: "#ff6b6b" }}>{row.min}</td>
                        <td style={{ padding: "7px 12px", color: "#ff6b6b" }}>{row.max}</td>
                        <td style={{ padding: "7px 12px", color: "#ffd43b" }}>{row.iqr}</td>
                        <td style={{ padding: "7px 12px", color: "#cc5de8" }}>{row.skewness}</td>
                        <td style={{ padding: "7px 12px", color: "#51cf66" }}>{row.ci_95_low}</td>
                        <td style={{ padding: "7px 12px", color: "#51cf66" }}>{row.ci_95_high}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
