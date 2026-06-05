import { useState } from "react";
import { API, CITIES, CITY_COLORS } from "../utils/api";
import { PageHeader, Card, Select, Loading, Grid, SectionTitle, StatCard } from "../components/UI";

const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function WeatherIcon({ rain, temp }) {
  if (rain > 10) return "🌧️";
  if (rain > 2)  return "🌦️";
  if (temp > 38) return "🔥";
  if (temp > 28) return "☀️";
  if (temp < 10) return "🥶";
  return "⛅";
}

export default function AIForecast() {
  const [city, setCity]       = useState("Lahore");
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  const fetchForecast = async () => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const result = await API.get("/ai_forecast", { city });
      setData(result);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  };

  const cityColor = CITY_COLORS[city] || "#00d4ff";

  return (
    <div style={{ padding: 32, maxWidth: 1200 }}>
      <PageHeader
        title="AI Weather Forecast"
        subtitle="Real-time data from Open-Meteo · 3-day forecast · Powered by Llama 3.3 70B via Groq"
        icon="🤖"
      />

      {/* Controls */}
      <div style={{ display: "flex", gap: 16, alignItems: "flex-end", marginBottom: 28 }}>
        <Select label="Select City" value={city} onChange={setCity} options={CITIES} />
        <button onClick={fetchForecast} disabled={loading} style={{
          background: loading
            ? "rgba(0,212,255,0.2)"
            : `linear-gradient(135deg, ${cityColor} 0%, #0066ff 100%)`,
          border: "none", borderRadius: 8, padding: "9px 28px",
          color: "#fff", fontWeight: 700, fontSize: 14, cursor: loading ? "not-allowed" : "pointer",
          boxShadow: loading ? "none" : `0 0 20px ${cityColor}40`,
          transition: "all 0.2s",
        }}>
          {loading ? "Fetching..." : "🔮 Get AI Forecast"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <Card style={{ marginBottom: 20, border: "1px solid rgba(239,83,80,0.3)" }}>
          <div style={{ color: "#ef5350", fontSize: 13 }}>⚠️ {error}</div>
          <div style={{ color: "#546e7a", fontSize: 12, marginTop: 4 }}>
            Check: backend running? Groq API key set? Internet connection?
          </div>
        </Card>
      )}

      {loading && (
        <Card>
          <div style={{ textAlign: "center", padding: 40 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🌍</div>
            <div style={{ color: "#00d4ff", fontWeight: 600, marginBottom: 4 }}>Fetching real-time weather...</div>
            <div style={{ color: "#546e7a", fontSize: 12 }}>Open-Meteo → Groq Llama 3.3 70B → Your screen</div>
          </div>
        </Card>
      )}

      {data && (
        <>
          {/* AI Summary */}
          <Card glow style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20,
                boxShadow: "0 0 16px rgba(124,58,237,0.4)",
              }}>🤖</div>
              <div>
                <div style={{ fontSize: 11, color: "#7c3aed", textTransform: "uppercase",
                  letterSpacing: "1px", fontWeight: 700, marginBottom: 8 }}>
                  Llama 3.3 70B · {city} Forecast
                </div>
                <div style={{ fontSize: 14, color: "#000000", lineHeight: 1.7 }}>
                  {data.ai_summary}
                </div>
                <div style={{ fontSize: 11, color: "#37474f", marginTop: 8 }}>
                  Source: {data.source}
                </div>
              </div>
            </div>
          </Card>

          {/* 3-Day Forecast Cards */}
          <div style={{ marginBottom: 20 }}>
            <SectionTitle>3-Day Forecast</SectionTitle>
            <Grid cols={3} gap={16}>
              {data.forecast.map((day, i) => {
                const date    = new Date(day.date);
                const weekday = WEEKDAYS[date.getDay()];
                const isToday = i === 0;
                return (
                  <Card key={day.date} style={{
                    border: isToday ? `1px solid ${cityColor}50` : "1px solid rgba(255,255,255,0.07)",
                    boxShadow: isToday ? `0 0 24px ${cityColor}15` : undefined,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                      <div>
                        <div style={{ fontSize: 12, color: "#546e7a" }}>
                          {isToday ? "Today" : i === 1 ? "Tomorrow" : weekday}
                        </div>
                        <div style={{ fontSize: 13, color: "#666666" }}>{day.date}</div>
                      </div>
                      <div style={{ fontSize: 36 }}>
                        <WeatherIcon rain={day.rainfall} temp={day.temp_max} />
                      </div>
                    </div>

                    {/* Temp bar */}
                    <div style={{ marginBottom: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                        <span style={{ fontSize: 28, fontWeight: 800, color: cityColor }}>
                          {day.temp_max}°
                        </span>
                        <span style={{ fontSize: 18, color: "#546e7a", alignSelf: "flex-end", marginBottom: 2 }}>
                          {day.temp_min}°
                        </span>
                      </div>
                      <div style={{ height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2, overflow: "hidden" }}>
                        <div style={{
                          height: "100%", borderRadius: 2,
                          width: `${Math.min(100, (day.temp_max / 50) * 100)}%`,
                          background: `linear-gradient(90deg, #74c0fc, ${cityColor})`,
                        }} />
                      </div>
                    </div>

                    {/* Stats */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      {[
                        { icon: "💧", label: "Rain",     value: `${day.rainfall} mm` },
                        { icon: "💨", label: "Wind",     value: `${day.wind} km/h` },
                        { icon: "🌫️", label: "Humidity", value: `${day.humidity}%` },
                        { icon: "🌡️", label: "Range",    value: `${day.temp_min}–${day.temp_max}°C` },
                      ].map(item => (
                        <div key={item.label} style={{
                          background: "rgba(0,0,0,0.2)", borderRadius: 6, padding: "6px 8px",
                        }}>
                          <div style={{ fontSize: 11, color: "#546e7a" }}>{item.icon} {item.label}</div>
                          <div style={{ fontSize: 13, color: "#000000", fontWeight: 600 }}>{item.value}</div>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </Grid>
          </div>

          {/* Historical context */}
          {data.historical && (
            <Card>
              <SectionTitle>Past 7 Days — Historical Context</SectionTitle>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                      {["Date", "Max Temp", "Min Temp", "Rainfall"].map(h => (
                        <th key={h} style={{ padding: "8px 12px", textAlign: "left",
                          color: "#546e7a", fontWeight: 600, fontSize: 10,
                          textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.historical.map((day, i) => (
                      <tr key={day.date} style={{
                        background: i % 2 === 0 ? "#f5f5f5" : "transparent",
                        borderBottom: "1px solid #e0e0e0",
                      }}>
                        <td style={{ padding: "7px 12px", color: "#666666" }}>{day.date}</td>
                        <td style={{ padding: "7px 12px", color: "#ff6b6b", fontWeight: 600 }}>{day.temp_max}°C</td>
                        <td style={{ padding: "7px 12px", color: "#74c0fc" }}>{day.temp_min}°C</td>
                        <td style={{ padding: "7px 12px", color: "#cc5de8" }}>{day.rainfall} mm</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      {/* Empty state */}
      {!data && !loading && !error && (
        <Card style={{ textAlign: "center", padding: 60 }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>🌤️</div>
          <div style={{ color: "#546e7a", fontSize: 14 }}>
            Select a city and click <strong style={{ color: "#00d4ff" }}>Get AI Forecast</strong> to see real-time weather
          </div>
          <div style={{ color: "#37474f", fontSize: 12, marginTop: 8 }}>
            Real data from Open-Meteo · AI analysis by Llama 3.3 70B
          </div>
        </Card>
      )}
    </div>
  );
}
