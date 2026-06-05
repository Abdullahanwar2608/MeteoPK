import { useState, useEffect } from "react";
import { ScatterChart, Scatter, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
         LineChart, Line, ComposedChart, BarChart, Bar } from "recharts";
import { API, CITIES, VARIABLES, VAR_LABELS } from "../utils/api";
import { PageHeader, Card, StatCard, Select, Loading, Grid, SectionTitle } from "../components/UI";

export default function Regression() {
  const [city, setCity] = useState("Lahore");
  const [xVar, setXVar] = useState("humidity");
  const [yVar, setYVar] = useState("temperature");
  const [degree, setDegree] = useState("1");
  const [data, setData] = useState(null);

  useEffect(() => {
    setData(null);
    API.get("/regression", { city, x_var: xVar, y_var: yVar, degree }).then(setData);
  }, [city, xVar, yVar, degree]);

  const varOptions = VARIABLES.map(v => ({ value: v, label: VAR_LABELS[v] }));

  // Build combined scatter + fit line data for the composed chart
  const chartData = data ? [
    ...data.scatter.map(p => ({ ...p, type: "data" })),
    ...data.fit_line.map(p => ({ ...p, type: "fit" })),
  ] : [];

  // Residual histogram
  const residualHist = () => {
    if (!data) return [];
    const res = data.residuals;
    const min = Math.min(...res), max = Math.max(...res);
    const bins = 20;
    const step = (max - min) / bins;
    const counts = Array(bins).fill(0);
    res.forEach(r => {
      const i = Math.min(bins - 1, Math.floor((r - min) / step));
      counts[i]++;
    });
    return counts.map((c, i) => ({
      bin: +(min + step * (i + 0.5)).toFixed(2),
      count: c,
    }));
  };

  const r2Quality = (r2) => {
    if (r2 > 0.8) return { label: "Excellent fit", color: "#51cf66" };
    if (r2 > 0.6) return { label: "Good fit", color: "#ffd43b" };
    if (r2 > 0.4) return { label: "Moderate fit", color: "#ff922b" };
    return { label: "Poor fit", color: "#ff6b6b" };
  };

  return (
    <div style={{ padding: 32, maxWidth: 1400 }}>
      <PageHeader title="Regression Modeling" subtitle="Polynomial regression · R² · RMSE · Residual analysis · Predictions" icon="📈" />

      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <Select label="City" value={city} onChange={setCity} options={CITIES} />
        <Select label="X (Predictor)" value={xVar} onChange={setXVar} options={varOptions} />
        <Select label="Y (Response)" value={yVar} onChange={setYVar} options={varOptions} />
        <Select label="Polynomial Degree" value={degree} onChange={setDegree}
          options={[{ value: "1", label: "Linear (degree 1)" }, { value: "2", label: "Quadratic (degree 2)" }, { value: "3", label: "Cubic (degree 3)" }]} />
      </div>

      {!data ? <Loading /> : (
        <>
          {/* Metrics */}
          <Grid cols={4} gap={12} style={{ marginBottom: 20 }}>
            <StatCard label="R² Score" value={data.metrics.r2}
              color={r2Quality(data.metrics.r2).color}
              sub={r2Quality(data.metrics.r2).label} />
            <StatCard label="RMSE" value={data.metrics.rmse} color="#333333"
              sub="Root Mean Square Error" />
            <StatCard label="MAE" value={data.metrics.mae} color="#999999"
              sub="Mean Absolute Error" />
            <StatCard label="Sample Size" value={data.metrics.n.toLocaleString()} color="#000000"
              sub={`Degree ${degree} polynomial`} />
          </Grid>

          {/* Model equation */}
          <Card style={{ marginBottom: 20 }}>
            <SectionTitle>Model Equation</SectionTitle>
            <div style={{ fontFamily: "monospace", fontSize: 14, color: "#000000", background: "rgba(0,0,0,0.3)", padding: "10px 14px", borderRadius: 8 }}>
              {yVar} = {data.intercept}
              {data.coefficients.slice(1).map((c, i) =>
                ` ${c >= 0 ? "+" : ""} ${c} × ${xVar}${i > 0 ? `^${i + 1}` : ""}`
              )}
            </div>
          </Card>

          <Grid cols={2} gap={16} style={{ marginBottom: 20 }}>
            {/* Scatter + Fit Line */}
            <Card glow>
              <SectionTitle>Data + Regression Fit</SectionTitle>
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart margin={{ top: 10, right: 20, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="x" type="number" name={VAR_LABELS[xVar]}
                    tick={{ fill: "#666666", fontSize: 10 }} axisLine={false} tickLine={false}
                    domain={['auto', 'auto']}
                    label={{ value: VAR_LABELS[xVar], position: "insideBottom", fill: "#666666", fontSize: 11, offset: -10 }} />
                  <YAxis dataKey="y" type="number" name={VAR_LABELS[yVar]}
                    tick={{ fill: "#666666", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000", fontSize: 12 }} />
                  <Scatter data={data.scatter} fill="#000000" fillOpacity={0.3} name="Data" />
                  <Line data={data.fit_line} type="monotone" dataKey="y" stroke="#666666"
                    strokeWidth={2.5} dot={false} name="Regression Fit" />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>

            {/* Residuals histogram */}
            <Card>
              <SectionTitle>Residuals Distribution</SectionTitle>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={residualHist()} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="bin" tick={{ fill: "#666666", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000", fontSize: 12 }} />
                  <Bar dataKey="count" name="Frequency" fill="url(#resGrad)" radius={[3, 3, 0, 0]} />
                  <defs>
                    <linearGradient id="resGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#cc5de8" />
                      <stop offset="100%" stopColor="#7950f2" stopOpacity={0.5} />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
              <div style={{ fontSize: 11, color: "#546e7a", marginTop: 8 }}>
                Normally distributed residuals → good model fit assumption holds
              </div>
            </Card>
          </Grid>

          {/* Prediction tool */}
          <PredictionTool data={data} xVar={xVar} yVar={yVar} degree={parseInt(degree)} />
        </>
      )}
    </div>
  );
}

function PredictionTool({ data, xVar, yVar, degree }) {
  const [inputVal, setInputVal] = useState("");
  const [prediction, setPrediction] = useState(null);

  const predict = () => {
    const x = parseFloat(inputVal);
    if (isNaN(x)) return;
    // Polynomial: y = c0 + c1*x + c2*x^2 + ...
    const coefs = data.coefficients;
    let y = data.intercept;
    for (let i = 1; i < coefs.length; i++) {
      y += coefs[i] * Math.pow(x, i);
    }
    setPrediction(+y.toFixed(3));
  };

  return (
    <Card glow>
      <SectionTitle>Live Prediction</SectionTitle>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
        <div>
          <label style={{ fontSize: 11, color: "#546e7a", textTransform: "uppercase", letterSpacing: "0.8px", display: "block", marginBottom: 4 }}>
            Enter {xVar.replace("_", " ")}
          </label>
          <input type="number" value={inputVal} onChange={e => setInputVal(e.target.value)}
            placeholder="Enter value"
            style={{
              background: "#ffffff", border: "1px solid rgba(99,179,237,0.2)",
              borderRadius: 6, padding: "8px 12px", color: "#000000", fontSize: 14, width: 160, outline: "none",
            }} />
        </div>
        <button onClick={predict} style={{
          background: "linear-gradient(90deg, #ff6b6b 0%, #cc5de8 100%)",
          border: "none", borderRadius: 6, padding: "8px 20px",
          color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer",
        }}>Predict →</button>
        {prediction !== null && (
          <div style={{ padding: "8px 20px", background: "rgba(0,212,255,0.1)", border: "1px solid rgba(0,212,255,0.3)", borderRadius: 8 }}>
            <span style={{ color: "#546e7a", fontSize: 12 }}>Predicted {yVar.replace("_"," ")}: </span>
            <span style={{ color: "#00d4ff", fontWeight: 800, fontSize: 20 }}>{prediction}</span>
          </div>
        )}
      </div>
    </Card>
  );
}
