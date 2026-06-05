import { useState, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Legend, BarChart, Bar } from "recharts";
import { API, CITY_COLORS, CITIES, VAR_LABELS } from "../utils/api";
import { PageHeader, Card, StatCard, Loading, Select, Grid, SectionTitle } from "../components/UI";

const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function Overview() {
  const [overview, setOverview] = useState(null);
  const [timeseries, setTimeseries] = useState(null);
  const [tsVar, setTsVar] = useState("temperature");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get("/overview").then(setOverview);
  }, []);

  useEffect(() => {
    setTimeseries(null);
    API.get("/multi_city_timeseries", { variable: tsVar }).then(d => {
      // sample every 3 months for chart performance
      const labels = {};
      d.series.forEach(s => {
        s.data.forEach(p => { labels[p.date] = true; });
      });
      const allDates = Object.keys(labels).sort().filter((_, i) => i % 3 === 0);
      const chartData = allDates.map(date => {
        const row = { date: date.slice(0, 7) };
        d.series.forEach(s => {
          const pt = s.data.find(p => p.date === date);
          if (pt) row[s.city] = pt.value;
        });
        return row;
      });
      setTimeseries(chartData);
      setLoading(false);
    });
  }, [tsVar]);

  if (loading) return <div style={{ padding: 32 }}><Loading /></div>;

  const topHot = overview?.city_summary?.slice().sort((a, b) => b.avg_temp - a.avg_temp)[0];
  const topRain = overview?.city_summary?.slice().sort((a, b) => b.total_rainfall - a.total_rainfall)[0];
  const topWind = overview?.city_summary?.slice().sort((a, b) => b.avg_wind - a.avg_wind)[0];

  return (
    <div style={{ padding: 32, maxWidth: 1400 }}>
      <PageHeader title="Pakistan Climate Overview" subtitle="6 years of daily weather data · 8 major cities · 2018–2023" icon="🌍" />

      {/* KPI row */}
      <Grid cols={4} gap={12} style={{ marginBottom: 24 }}>
        <StatCard label="Total Records" value={overview?.total_records?.toLocaleString()} color="#000000" />
        <StatCard label="Hottest City" value={topHot?.city} color="#333333" sub={`Avg ${topHot?.avg_temp}°C`} />
        <StatCard label="Most Rainfall" value={topRain?.city} color="#666666" sub={`${topRain?.total_rainfall?.toLocaleString()} mm total`} />
        <StatCard label="Windiest" value={topWind?.city} color="#999999" sub={`Avg ${topWind?.avg_wind} km/h`} />
      </Grid>

      {/* City comparison bar chart */}
      <Grid cols={2} gap={16} style={{ marginBottom: 20 }}>
        <Card>
          <SectionTitle>Average Temperature by City</SectionTitle>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={overview?.city_summary} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="city" tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000" }} />
              <Bar dataKey="avg_temp" name="Avg Temp (°C)" radius={[4, 4, 0, 0]}
                fill="url(#tempGrad)" />
              <defs>
                <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#333333" />
                  <stop offset="100%" stopColor="#666666" stopOpacity={0.6} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionTitle>Average Humidity by City</SectionTitle>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={overview?.city_summary} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="city" tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000" }} />
              <Bar dataKey="avg_humidity" name="Avg Humidity (%)" radius={[4, 4, 0, 0]} fill="url(#humGrad)" />
              <defs>
                <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#000000" />
                  <stop offset="100%" stopColor="#999999" stopOpacity={0.6} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </Grid>

      {/* Multi-city time series */}
      <Card glow>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <SectionTitle>Multi-City Time Series</SectionTitle>
          <Select value={tsVar} onChange={setTsVar} options={[
            { value: "temperature", label: "Temperature" },
            { value: "humidity", label: "Humidity" },
            { value: "rainfall", label: "Rainfall" },
            { value: "wind_speed", label: "Wind Speed" },
            { value: "pressure", label: "Pressure" },
          ]} />
        </div>
        {timeseries ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timeseries} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="date" tick={{ fill: "#666666", fontSize: 10 }} axisLine={false} tickLine={false}
                tickFormatter={v => v.slice(0, 7)} interval={5} />
              <YAxis tick={{ fill: "#666666", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #cccccc", borderRadius: 8, color: "#000000", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12, color: "#666666" }} />
              {CITIES.map(city => (
                <Line key={city} type="monotone" dataKey={city} stroke={CITY_COLORS[city]}
                  dot={false} strokeWidth={1.5} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        ) : <Loading />}
      </Card>
    </div>
  );
}
