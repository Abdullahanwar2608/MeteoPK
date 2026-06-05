import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LineChart, Line, ComposedChart, Area, ReferenceLine } from "recharts";
import { API, CITIES, VARIABLES, VAR_LABELS } from "../utils/api";
import { PageHeader, Card, StatCard, Select, Loading, Grid, SectionTitle } from "../components/UI";

export default function Distribution() {
  const [city, setCity] = useState("Lahore");
  const [variable, setVariable] = useState("temperature");
  const [data, setData] = useState(null);
  const [rainData, setRainData] = useState(null);
  const [queryVal, setQueryVal] = useState("");
  const [queryResult, setQueryResult] = useState(null);

  useEffect(() => {
    setData(null);
    setQueryResult(null);
    setQueryVal("");
    API.get("/distribution", { city, variable }).then(setData);
    API.get("/rainfall_probability", { city }).then(setRainData);
  }, [city, variable]);

  const handleProbQuery = () => {
    if (!data || !queryVal) return;
    const { mu, sigma } = data.normal_fit;
    const x = parseFloat(queryVal);
    const z = (x - mu) / sigma;
    const prob_below = normalCDF(z);
    setQueryResult({
      x, z: z.toFixed(3),
      prob_below: (prob_below * 100).toFixed(2),
      prob_above: ((1 - prob_below) * 100).toFixed(2),
    });
  };

  // Simple normal CDF approximation
  function normalCDF(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.3989423 * Math.exp(-z * z / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.7814779 + t * (-1.8212560 + t * 1.3302744))));
    return z > 0 ? 1 - p : p;
  }

  // Combine histogram + PDF for overlay
  const histPdfData = data?.histogram?.map((bin, i) => {
    const pdfPt = data.normal_fit.pdf.find(p => p.x >= bin.bin_start && p.x <= bin.bin_end);
    const binWidth = bin.bin_end - bin.bin_start;
    const scaledPdf = pdfPt ? pdfPt.y * binWidth * data.histogram.reduce((sum, b) => sum + b.count, 0) : 0;
    return {
      bin: bin.bin_mid,
      count: bin.count,
      pdf_scaled: Math.round(scaledPdf),
    };
  }) ?? [];

  const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return (
    <div style={{ padding: 32, maxWidth: 1400 }}>
      <PageHeader title="Probability Distributions" subtitle="Normal distribution fitting · PDF & CDF · Rainfall probability analysis" icon="🔔" />

      <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
        <Select label="City" value={city} onChange={setCity} options={CITIES} />
        <Select label="Variable" value={variable} onChange={setVariable} options={VARIABLES.map(v => ({ value: v, label: VAR_LABELS[v] }))} />
      </div>

      {!data ? <Loading /> : (
        <>
          {/* Normal Fit Stats */}
          <Grid cols={4} gap={12} style={{ marginBottom: 20 }}>
            <StatCard label="Fitted Mean (μ)" value={data.normal_fit.mu} color="#000000" />
            <StatCard label="Fitted Std (σ)" value={data.normal_fit.sigma} color="#333333" />
            <StatCard label="Within 1σ" value={`${(data.prob_within_1std * 100).toFixed(1)}%`} color="#51cf66" sub="Expected: 68.27%" />
            <StatCard label="Within 2σ" value={`${(data.prob_within_2std * 100).toFixed(1)}%`} color="#999999" sub="Expected: 95.45%" />
          </Grid>

          {/* Normality test badge */}
          <div style={{ marginBottom: 20, display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{
              background: data.normality_test.is_normal ? "rgba(76,175,80,0.1)" : "rgba(239,83,80,0.1)",
              border: `1px solid ${data.normality_test.is_normal ? "#4caf50" : "#ef5350"}40`,
              borderRadius: 8, padding: "8px 14px", fontSize: 12
            }}>
              <span style={{ color: data.normality_test.is_normal ? "#4caf50" : "#ef5350", fontWeight: 700 }}>
                {data.normality_test.is_normal ? "✓ Normally Distributed" : "✗ Not Normal"}
              </span>
              <span style={{ color: "#546e7a", marginLeft: 10 }}>
                Shapiro-Wilk W={data.normality_test.shapiro_stat} · p={data.normality_test.shapiro_p}
              </span>
            </div>
          </div>

          <Grid cols={2} gap={16} style={{ marginBottom: 20 }}>
            {/* Histogram + PDF overlay */}
            <Card glow>
              <SectionTitle>Histogram + Normal PDF Overlay</SectionTitle>
              <ResponsiveContainer width="100%" height={260}>
                <ComposedChart data={histPdfData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="bin" tick={{ fill: "#666666", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => v.toFixed(1)} />
                  <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000", fontSize: 12 }} />
                  <Bar dataKey="count" name="Frequency" fill="rgba(0,212,255,0.25)" stroke="#000000" strokeWidth={0.5} />
                  <Line type="monotone" dataKey="pdf_scaled" stroke="#666666" strokeWidth={2} dot={false} name="Normal PDF" />
                  <ReferenceLine x={data.normal_fit.mu} stroke="#ffd43b" strokeDasharray="5 5" label={{ value: "μ", fill: "#ffd43b", fontSize: 11 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>

            {/* CDF */}
            <Card>
              <SectionTitle>Cumulative Distribution Function (CDF)</SectionTitle>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={data.normal_fit.cdf} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="x" tick={{ fill: "#666666", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => v.toFixed(1)} interval={19} />
                  <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 1]} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                  <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000", fontSize: 12 }}
                    formatter={(v) => [`${(v * 100).toFixed(1)}%`, "P(X ≤ x)"]} />
                  <ReferenceLine y={0.5} stroke="#ffd43b" strokeDasharray="4 4" label={{ value: "50%", fill: "#ffd43b", fontSize: 10, position: "right" }} />
                  <Line type="monotone" dataKey="y" stroke="#000000" strokeWidth={2} dot={false} name="CDF" />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </Grid>

          {/* Probability Query Tool */}
          <Card style={{ marginBottom: 20 }}>
            <SectionTitle>Probability Query — P(X ≤ x)</SectionTitle>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
              <div>
                <label style={{ fontSize: 11, color: "#546e7a", textTransform: "uppercase", letterSpacing: "0.8px", display: "block", marginBottom: 4 }}>
                  Enter value for {VAR_LABELS[variable]}
                </label>
                <input
                  type="number"
                  value={queryVal}
                  onChange={e => setQueryVal(e.target.value)}
                  placeholder={`e.g. ${data.normal_fit.mu}`}
                  style={{
                    background: "#ffffff", border: "1px solid rgba(99,179,237,0.2)",
                    borderRadius: 6, padding: "8px 12px", color: "#000000", fontSize: 14,
                    width: 160, outline: "none",
                  }}
                />
              </div>
              <button onClick={handleProbQuery} style={{
                background: "linear-gradient(90deg, #00d4ff 0%, #0066ff 100%)",
                border: "none", borderRadius: 6, padding: "8px 20px", color: "#fff",
                fontWeight: 600, fontSize: 13, cursor: "pointer",
              }}>Calculate</button>
              {queryResult && (
                <div style={{ display: "flex", gap: 20, marginLeft: 16, fontSize: 13 }}>
                  <div><span style={{ color: "#546e7a" }}>Z-score: </span><span style={{ color: "#ffd43b", fontWeight: 600 }}>{queryResult.z}</span></div>
                  <div><span style={{ color: "#546e7a" }}>P(X ≤ {queryResult.x}): </span><span style={{ color: "#51cf66", fontWeight: 700 }}>{queryResult.prob_below}%</span></div>
                  <div><span style={{ color: "#546e7a" }}>P(X &gt; {queryResult.x}): </span><span style={{ color: "#ff6b6b", fontWeight: 700 }}>{queryResult.prob_above}%</span></div>
                </div>
              )}
            </div>
          </Card>

          {/* Rainfall Probability */}
          {rainData && (
            <Card>
              <SectionTitle>Monthly Rainfall Probability — {city}</SectionTitle>
              <Grid cols={2} gap={16}>
                <div>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={rainData.monthly_probabilities.map(d => ({ ...d, month: MONTH_NAMES[d.month - 1] }))}
                      margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                      <XAxis dataKey="month" tick={{ fill: "#666666", fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#666666", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                      <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000", fontSize: 12 }}
                        formatter={v => `${(v * 100).toFixed(1)}%`} />
                      <Bar dataKey="prob_any_rain" name="P(Rain)" fill="#74c0fc" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="prob_heavy_rain" name="P(Heavy Rain)" fill="#cc5de8" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <StatCard label="P(Rain any day)" value={`${(rainData.overall_rain_probability * 100).toFixed(1)}%`} color="#74c0fc" />
                  <StatCard label="P(Heavy Rain >10mm)" value={`${(rainData.overall_heavy_rain_prob * 100).toFixed(1)}%`} color="#666666" />
                  <StatCard label="Exp. Distribution Scale" value={rainData.exponential_fit.scale} color="#999999" sub="Fitted to non-zero days" />
                </div>
              </Grid>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
