import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
         LineChart, Line, Legend } from "recharts";
import { API, CITIES, VARIABLES, VAR_LABELS, CITY_COLORS, SEASON_COLORS } from "../utils/api";
import { PageHeader, Card, Select, Loading, Grid, SectionTitle, StatCard } from "../components/UI";

const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function heatmapColor(val, min, max, variable) {
  if (val === null) return "rgba(255,255,255,0.03)";
  const t = (val - min) / (max - min);
  if (variable === "temperature") {
    // blue → orange → red
    const r = Math.round(30 + t * 225);
    const g = Math.round(100 - t * 70);
    const b = Math.round(220 - t * 200);
    return `rgba(${r},${g},${b},0.85)`;
  } else if (variable === "rainfall") {
    const b = Math.round(100 + t * 155);
    return `rgba(0,${Math.round(150 * t)},${b},0.8)`;
  } else {
    const v = Math.round(30 + t * 225);
    return `rgba(0,${v},${Math.round(255 - t * 100)},0.75)`;
  }
}

export default function Heatmap() {
  const [variable, setVariable] = useState("temperature");
  const [city, setCity] = useState("Lahore");
  const [heatData, setHeatData] = useState(null);
  const [seasonal, setSeasonal] = useState(null);
  const [annualTrend, setAnnualTrend] = useState(null);

  useEffect(() => {
    setHeatData(null);
    API.get("/heatmap", { variable }).then(setHeatData);
    API.get("/annual_trend", { variable }).then(setAnnualTrend);
  }, [variable]);

  useEffect(() => {
    setSeasonal(null);
    API.get("/seasonal_comparison", { city, variable }).then(setSeasonal);
  }, [city, variable]);

  // Compute min/max for color scale
  const allVals = heatData?.data.flatMap(r => r.values.filter(v => v !== null)) ?? [];
  const minVal = allVals.length ? Math.min(...allVals) : 0;
  const maxVal = allVals.length ? Math.max(...allVals) : 100;

  return (
    <div style={{ padding: 32, maxWidth: 1400 }}>
      <PageHeader title="Climate Heatmap" subtitle="City × Month grid · Seasonal box plots · Annual trend analysis" icon="🌡️" />

      <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
        <Select label="Variable" value={variable} onChange={setVariable}
          options={VARIABLES.map(v => ({ value: v, label: VAR_LABELS[v] }))} />
        <Select label="City (Seasonal)" value={city} onChange={setCity} options={CITIES} />
      </div>

      {!heatData ? <Loading /> : (
        <>
          {/* Main Heatmap Grid */}
          <Card glow style={{ marginBottom: 20 }}>
            <SectionTitle>Monthly Average Heatmap — {VAR_LABELS[variable]}</SectionTitle>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 3, fontSize: 12 }}>
                <thead>
                  <tr>
                    <th style={{ padding: "6px 12px", textAlign: "left", color: "#546e7a", fontSize: 10, fontWeight: 600 }}>City</th>
                    {MONTH_LABELS.map(m => (
                      <th key={m} style={{ padding: "6px 8px", textAlign: "center", color: "#546e7a", fontSize: 10, fontWeight: 600 }}>{m}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {heatData.data.map(row => (
                    <tr key={row.city}>
                      <td style={{ padding: "4px 12px", color: "#666666", fontWeight: 600, fontSize: 12, whiteSpace: "nowrap" }}>
                        {row.city}
                      </td>
                      {row.values.map((val, i) => (
                        <td key={i} style={{
                          padding: "10px 6px", textAlign: "center",
                          background: heatmapColor(val, minVal, maxVal, variable),
                          borderRadius: 4, fontSize: 11, fontWeight: 600,
                          color: val !== null && (val - minVal) / (maxVal - minVal) > 0.4 ? "#fff" : "#ccc",
                          cursor: "default",
                        }} title={`${row.city} ${MONTH_LABELS[i]}: ${val}`}>
                          {val !== null ? val.toFixed(1) : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Color scale legend */}
            <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "#546e7a" }}>
              <span>{minVal.toFixed(1)}</span>
              <div style={{
                flex: 1, maxWidth: 200, height: 8, borderRadius: 4,
                background: variable === "temperature"
                  ? "linear-gradient(90deg, #1e64dc 0%, #ff6b1a 100%)"
                  : "linear-gradient(90deg, #1a1a3a 0%, #0096ff 100%)",
              }} />
              <span>{maxVal.toFixed(1)}</span>
              <span style={{ marginLeft: 4 }}>{VAR_LABELS[variable].match(/\(([^)]+)\)/)?.[1] ?? ""}</span>
            </div>
          </Card>

          <Grid cols={2} gap={16} style={{ marginBottom: 20 }}>
            {/* Seasonal Box-plot style */}
            {seasonal && (
              <Card>
                <SectionTitle>Seasonal Distribution — {city}</SectionTitle>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={seasonal.seasons} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="season" tick={{ fill: "#666666", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000", fontSize: 12 }}
                      formatter={(v, n) => [v, n]} />
                    <Bar dataKey="q1" stackId="box" fill="transparent" legendType="none" />
                    <Bar dataKey="median" name="Median" radius={[2,2,0,0]}
                      fill="url(#boxGrad)" />
                    <defs>
                      <linearGradient id="boxGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#000000" />
                        <stop offset="100%" stopColor="#999999" stopOpacity={0.7} />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {seasonal.seasons.map(s => (
                    <div key={s.season} style={{
                      background: "rgba(0,0,0,0.25)", borderRadius: 8, padding: "8px 12px",
                      border: `1px solid ${SEASON_COLORS[s.season]}30`, fontSize: 11,
                    }}>
                      <div style={{ color: SEASON_COLORS[s.season], fontWeight: 700, marginBottom: 4 }}>{s.season}</div>
                      <div style={{ color: "#666666" }}>Q1: {s.q1}</div>
                      <div style={{ color: "#000000", fontWeight: 600 }}>Med: {s.median}</div>
                      <div style={{ color: "#666666" }}>Q3: {s.q3}</div>
                      <div style={{ color: "#546e7a" }}>Mean: {s.mean}</div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Annual trend */}
            {annualTrend && (
              <Card>
                <SectionTitle>Year-over-Year Trend — All Cities</SectionTitle>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="year" type="number" domain={[2018, 2023]} tickCount={6}
                      tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000", fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11, color: "#666666" }} />
                    {annualTrend.series.map(s => (
                      <Line key={s.city} data={s.data} type="monotone" dataKey="value"
                        name={s.city} stroke={CITY_COLORS[s.city]}
                        strokeWidth={1.5} dot={{ r: 3, fill: CITY_COLORS[s.city] }} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}
          </Grid>
        </>
      )}
    </div>
  );
}
