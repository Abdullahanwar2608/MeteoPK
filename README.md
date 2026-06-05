# MeteoPK — Pakistan Climate Analytics Dashboard


---

## Quick Start

### Step 1 — Python backend
```bash
# Install dependencies (inside venv or with --break-system-packages)
pip install pandas numpy scipy scikit-learn

# Add your Groq API key in backend/api.py line 18:
# GROQ_API_KEY = "gsk_YOUR_NEW_KEY_HERE"

# Kill any old instance then run:
fuser -k 8765/tcp
python3 backend/api.py
```

### Step 2 — React frontend
```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:5173
```

### Step 3 — Electron (optional desktop wrapper)
```bash
# Root directory
npm install
NODE_ENV=development npx electron .
```

---

## Features
- Overview — 8 cities, 6 years, KPI cards, multi-city time series
- Descriptive — mean/median/std/CI/skewness/kurtosis, all-cities table
- Distributions — histogram + normal PDF overlay + CDF + probability query
- Correlation — clickable heatmap matrix + scatter plot + Pearson/Spearman
- Regression — polynomial degree 1/2/3 + residuals + live prediction
- Heatmap — city×month color grid + seasonal box plots + YoY trend
- AI Forecast — real-time Open-Meteo data + Llama 3.3 70B via Groq

---

## Dataset
`data/pakistan_weather.csv` — 17,528 daily records
Cities: Karachi, Lahore, Islamabad, Peshawar, Quetta, Multan, Faisalabad, Hyderabad
Period: 2018–2023
Variables: temperature, humidity, rainfall, wind_speed, pressure, season
