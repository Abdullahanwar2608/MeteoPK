"""
MeteoPK - Pakistan Climate Analytics Dashboard
Backend API Server — with Groq AI Forecast
"""

import json
import http.server
import urllib.parse
import urllib.request
from http import HTTPStatus
import pandas as pd
import numpy as np
from scipy import stats
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import PolynomialFeatures
from sklearn.metrics import r2_score, mean_squared_error
import os
import warnings
warnings.filterwarnings('ignore')

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))
except ImportError:
    pass

# ── Groq config ───────────────────────────────────────────────────────────────
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_MODEL   = "llama-3.3-70b-versatile"

# ── Dataset ───────────────────────────────────────────────────────────────────
DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'data', 'pakistan_weather.csv')

def get_season(month):
    if month in [11, 12, 1, 2]: return 'Winter'
    elif month in [3, 4, 5]: return 'Spring'
    elif month in [6, 7, 8]: return 'Summer'
    else: return 'Monsoon'

def update_dataset_on_startup():
    try:
        if not os.path.exists(DATA_PATH): return
        df_existing = pd.read_csv(DATA_PATH)
        latest_date_str = df_existing['date'].max()
        latest_date = pd.to_datetime(latest_date_str).date()
        today = pd.Timestamp.now().date()
        
        days_missing = (today - latest_date).days
        if days_missing <= 1:
            print("Dataset is up to date.")
            return
            
        print(f"Dataset is {days_missing} days behind. Fetching updates...")
        past_days = min(days_missing, 90)
        
        new_rows = []
        # Need coordinates for API
        coords = {
            'Lahore':     (31.5497, 74.3436),
            'Karachi':    (24.8607, 67.0011),
            'Islamabad':  (33.6844, 73.0479),
            'Peshawar':   (34.0151, 71.5249),
            'Quetta':     (30.1798, 66.9750),
            'Multan':     (30.1575, 71.5249),
            'Faisalabad': (31.4504, 73.1350),
            'Hyderabad':  (25.3960, 68.3578),
        }
        
        import urllib.request, json
        for city, (lat, lon) in coords.items():
            url = (
                f"https://api.open-meteo.com/v1/forecast?"
                f"latitude={lat}&longitude={lon}"
                f"&daily=temperature_2m_mean,relative_humidity_2m_mean,precipitation_sum,wind_speed_10m_max"
                f"&past_days={past_days}&forecast_days=0"
                f"&timezone=Asia%2FKarachi"
            )
            try:
                with urllib.request.urlopen(url, timeout=10) as r:
                    data = json.load(r)
                daily = data['daily']
                for i, date_str in enumerate(daily['time']):
                    d_obj = pd.to_datetime(date_str).date()
                    if latest_date < d_obj < today:
                        temp = daily['temperature_2m_mean'][i]
                        hum = daily['relative_humidity_2m_mean'][i]
                        rain = daily['precipitation_sum'][i]
                        wind = daily['wind_speed_10m_max'][i]
                        if temp is None: continue
                        
                        m = d_obj.month
                        y = d_obj.year
                        new_rows.append({
                            'date': date_str,
                            'city': city,
                            'temperature': round(temp, 2),
                            'humidity': round(hum, 2),
                            'rainfall': round(rain, 2),
                            'wind_speed': round(wind, 2),
                            'pressure': 1010.0,
                            'month': m,
                            'year': y,
                            'season': get_season(m)
                        })
            except Exception as e:
                print(f"Failed to fetch for {city}: {e}")
                
        if new_rows:
            new_df = pd.DataFrame(new_rows)
            new_df.to_csv(DATA_PATH, mode='a', header=False, index=False)
            print(f"Appended {len(new_rows)} new records to {DATA_PATH}.")
    except Exception as e:
        print(f"Dataset update failed: {e}")

# Run update before loading dataset
update_dataset_on_startup()

df = pd.read_csv(DATA_PATH, parse_dates=['date'])
df['month']  = df['date'].dt.month
df['year']   = df['date'].dt.year

CITIES    = sorted(df['city'].unique().tolist())
VARIABLES = ['temperature', 'humidity', 'rainfall', 'wind_speed', 'pressure']
SEASONS   = ['Winter', 'Spring', 'Summer', 'Monsoon']

CITY_COORDS = {
    'Lahore':     (31.5497, 74.3436),
    'Karachi':    (24.8607, 67.0011),
    'Islamabad':  (33.6844, 73.0479),
    'Peshawar':   (34.0151, 71.5249),
    'Quetta':     (30.1798, 66.9750),
    'Multan':     (30.1575, 71.5249),
    'Faisalabad': (31.4504, 73.1350),
    'Hyderabad':  (25.3960, 68.3578),
}

# ── Helpers ───────────────────────────────────────────────────────────────────
def confidence_interval(data, confidence=0.95):
    data = data.dropna()
    n    = len(data)
    mean = data.mean()
    se   = stats.sem(data)
    h    = se * stats.t.ppf((1 + confidence) / 2., n - 1)
    return round(mean - h, 3), round(mean + h, 3)

def descriptive_stats(series):
    s = series.dropna()
    ci_low, ci_high = confidence_interval(s)
    return {
        'count':    int(len(s)),
        'mean':     round(float(s.mean()), 3),
        'median':   round(float(s.median()), 3),
        'std':      round(float(s.std()), 3),
        'variance': round(float(s.var()), 3),
        'min':      round(float(s.min()), 3),
        'max':      round(float(s.max()), 3),
        'q1':       round(float(s.quantile(0.25)), 3),
        'q3':       round(float(s.quantile(0.75)), 3),
        'iqr':      round(float(s.quantile(0.75) - s.quantile(0.25)), 3),
        'skewness': round(float(s.skew()), 4),
        'kurtosis': round(float(s.kurtosis()), 4),
        'ci_95_low':  ci_low,
        'ci_95_high': ci_high,
        'range': round(float(s.max() - s.min()), 3),
        'cv':    round(float(s.std() / s.mean() * 100), 3) if s.mean() != 0 else 0,
    }

def groq_chat(prompt):
    """Call Groq API — returns text string"""
    payload = json.dumps({
        "model": GROQ_MODEL,
        "max_tokens": 300,
        "messages": [{"role": "user", "content": prompt}]
    }).encode('utf-8')

    req = urllib.request.Request(
        "https://api.groq.com/openai/v1/chat/completions",
        data=payload,
        headers={
            "Content-Type":  "application/json",
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "User-Agent":    "MeteoPK/1.0",
        }
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        data = json.load(r)
    return data['choices'][0]['message']['content']

# ── Endpoint handlers ─────────────────────────────────────────────────────────

def handle_overview(params):
    result = {
        'total_records': len(df),
        'cities': CITIES,
        'date_range': {
            'start': str(df['date'].min().date()),
            'end':   str(df['date'].max().date()),
        },
        'city_summary': []
    }
    for city in CITIES:
        sub = df[df['city'] == city]
        result['city_summary'].append({
            'city':         city,
            'avg_temp':     round(float(sub['temperature'].mean()), 1),
            'avg_humidity': round(float(sub['humidity'].mean()), 1),
            'total_rainfall': round(float(sub['rainfall'].sum()), 1),
            'avg_wind':     round(float(sub['wind_speed'].mean()), 1),
        })
    return result


def handle_descriptive(params):
    city     = params.get('city',     ['Lahore'])[0]
    variable = params.get('variable', ['temperature'])[0]
    sub      = df[df['city'] == city][variable]
    stats_r  = descriptive_stats(sub)

    seasonal = []
    for season in SEASONS:
        s_data = df[(df['city'] == city) & (df['season'] == season)][variable]
        if len(s_data) > 0:
            ci_l, ci_h = confidence_interval(s_data)
            seasonal.append({
                'season': season,
                'mean':   round(float(s_data.mean()), 2),
                'std':    round(float(s_data.std()), 2),
                'ci_low': ci_l, 'ci_high': ci_h,
            })

    monthly = df[df['city'] == city].groupby('month')[variable].mean().reset_index()
    monthly_list = [{'month': int(r['month']), 'value': round(float(r[variable]), 2)}
                    for _, r in monthly.iterrows()]

    return {'city': city, 'variable': variable, 'stats': stats_r,
            'seasonal': seasonal, 'monthly': monthly_list}


def handle_all_descriptive(params):
    variable = params.get('variable', ['temperature'])[0]
    result   = []
    for city in CITIES:
        s = descriptive_stats(df[df['city'] == city][variable])
        s['city'] = city
        result.append(s)
    return result


def handle_timeseries(params):
    city     = params.get('city',     ['Lahore'])[0]
    variable = params.get('variable', ['temperature'])[0]
    sub      = df[df['city'] == city].copy()
    sub['year_month'] = sub['date'].dt.to_period('M').astype(str)
    ts = sub.groupby('year_month')[variable].mean().reset_index().sort_values('year_month')
    return {
        'city': city, 'variable': variable,
        'data': [{'date': r['year_month'], 'value': round(float(r[variable]), 2)}
                 for _, r in ts.iterrows()]
    }


def handle_multi_city_timeseries(params):
    variable = params.get('variable', ['temperature'])[0]
    result   = {'variable': variable, 'series': []}
    for city in CITIES:
        sub = df[df['city'] == city].copy()
        sub['year_month'] = sub['date'].dt.to_period('M').astype(str)
        ts  = sub.groupby('year_month')[variable].mean().reset_index().sort_values('year_month')
        result['series'].append({
            'city': city,
            'data': [{'date': r['year_month'], 'value': round(float(r[variable]), 2)}
                     for _, r in ts.iterrows()]
        })
    return result


def handle_distribution(params):
    city     = params.get('city',     ['Lahore'])[0]
    variable = params.get('variable', ['temperature'])[0]
    data     = df[df['city'] == city][variable].dropna()

    counts, bin_edges = np.histogram(data, bins=30)
    histogram = [{
        'bin_start': round(float(bin_edges[i]), 2),
        'bin_end':   round(float(bin_edges[i+1]), 2),
        'bin_mid':   round(float((bin_edges[i] + bin_edges[i+1]) / 2), 2),
        'count':     int(counts[i]),
        'frequency': round(float(counts[i] / len(data)), 4),
    } for i in range(len(counts))]

    mu, sigma = stats.norm.fit(data)
    x_range   = np.linspace(data.min(), data.max(), 200)
    pdf_vals  = stats.norm.pdf(x_range, mu, sigma)

    sample = data.sample(min(500, len(data)), random_state=42)
    shapiro_stat, shapiro_p = stats.shapiro(sample)
    _, skew_p = stats.skewtest(data)
    _, kurt_p = stats.kurtosistest(data)

    cdf_x = np.linspace(data.min(), data.max(), 100)
    cdf_y = stats.norm.cdf(cdf_x, mu, sigma)

    return {
        'city': city, 'variable': variable,
        'histogram': histogram,
        'normal_fit': {
            'mu': round(float(mu), 3), 'sigma': round(float(sigma), 3),
            'pdf': [{'x': round(float(x), 3), 'y': round(float(y), 6)}
                    for x, y in zip(x_range, pdf_vals)],
            'cdf': [{'x': round(float(x), 3), 'y': round(float(y), 4)}
                    for x, y in zip(cdf_x, cdf_y)],
        },
        'normality_test': {
            'shapiro_stat': round(float(shapiro_stat), 4),
            'shapiro_p':    round(float(shapiro_p), 6),
            'is_normal':    bool(shapiro_p > 0.05),
            'skew_p':       round(float(skew_p), 6),
            'kurt_p':       round(float(kurt_p), 6),
        },
        'prob_within_1std': round(float(stats.norm.cdf(mu+sigma, mu, sigma) - stats.norm.cdf(mu-sigma, mu, sigma)), 4),
        'prob_within_2std': round(float(stats.norm.cdf(mu+2*sigma, mu, sigma) - stats.norm.cdf(mu-2*sigma, mu, sigma)), 4),
    }


def handle_rainfall_probability(params):
    city      = params.get('city', ['Lahore'])[0]
    rain_data = df[df['city'] == city]['rainfall']

    monthly_probs = []
    for month in range(1, 13):
        m_data = df[(df['city'] == city) & (df['month'] == month)]['rainfall']
        monthly_probs.append({
            'month':           month,
            'avg_rainfall':    round(float(m_data.mean()), 2),
            'prob_any_rain':   round(float((m_data > 0.5).mean()), 4),
            'prob_heavy_rain': round(float((m_data > 10).mean()), 4),
        })

    rain_nonzero = rain_data[rain_data > 0]
    loc, scale   = stats.expon.fit(rain_nonzero, floc=0)

    return {
        'city': city,
        'monthly_probabilities':   monthly_probs,
        'exponential_fit':         {'scale': round(float(scale), 3), 'mean': round(float(scale), 3)},
        'overall_rain_probability': round(float((rain_data > 0.5).mean()), 4),
        'overall_heavy_rain_prob':  round(float((rain_data > 10).mean()), 4),
    }


def handle_correlation(params):
    city  = params.get('city',  ['Lahore'])[0]
    x_var = params.get('x_var', ['temperature'])[0]
    y_var = params.get('y_var', ['humidity'])[0]
    sub   = df[df['city'] == city][VARIABLES].dropna()

    corr_matrix = sub.corr().round(3)
    matrix_data = [[round(float(corr_matrix.loc[v1, v2]), 3) for v2 in VARIABLES]
                   for v1 in VARIABLES]

    scatter_sample = sub[[x_var, y_var]].sample(min(300, len(sub)), random_state=42)
    scatter        = [{'x': round(float(r[x_var]), 2), 'y': round(float(r[y_var]), 2)}
                      for _, r in scatter_sample.iterrows()]

    pearson_r,  pearson_p  = stats.pearsonr(sub[x_var],  sub[y_var])
    spearman_r, spearman_p = stats.spearmanr(sub[x_var], sub[y_var])

    return {
        'city': city, 'variables': VARIABLES,
        'matrix': matrix_data, 'scatter': scatter,
        'x_var': x_var, 'y_var': y_var,
        'pearson':  {'r': round(float(pearson_r),  4), 'p': round(float(pearson_p),  6)},
        'spearman': {'r': round(float(spearman_r), 4), 'p': round(float(spearman_p), 6)},
    }


def handle_regression(params):
    city   = params.get('city',   ['Lahore'])[0]
    x_var  = params.get('x_var',  ['humidity'])[0]
    y_var  = params.get('y_var',  ['temperature'])[0]
    degree = int(params.get('degree', ['2'])[0])

    sub  = df[df['city'] == city][[x_var, y_var]].dropna()
    X    = sub[x_var].values.reshape(-1, 1)
    y    = sub[y_var].values
    poly = PolynomialFeatures(degree=degree)
    X_p  = poly.fit_transform(X)

    model  = LinearRegression().fit(X_p, y)
    y_pred = model.predict(X_p)
    r2     = r2_score(y, y_pred)
    rmse   = float(np.sqrt(mean_squared_error(y, y_pred)))
    mae    = float(np.mean(np.abs(y - y_pred)))

    x_plot   = np.linspace(X.min(), X.max(), 200)
    y_plot   = model.predict(poly.transform(x_plot.reshape(-1, 1)))
    idx      = np.random.choice(len(X), min(300, len(X)), replace=False)

    return {
        'city': city, 'x_var': x_var, 'y_var': y_var, 'degree': degree,
        'metrics': {'r2': round(float(r2), 4), 'rmse': round(float(rmse), 4),
                    'mae': round(float(mae), 4), 'n': len(y)},
        'coefficients': [round(float(c), 6) for c in model.coef_],
        'intercept':    round(float(model.intercept_), 6),
        'scatter':   [{'x': round(float(X[i][0]), 2), 'y': round(float(y[i]), 2)} for i in idx],
        'fit_line':  [{'x': round(float(x_plot[i]), 2), 'y': round(float(y_plot[i]), 2)} for i in range(len(x_plot))],
        'residuals': [round(float(r), 3) for r in (y - y_pred)[:200]],
    }


def handle_heatmap(params):
    variable = params.get('variable', ['temperature'])[0]
    pivot    = df.groupby(['city', 'month'])[variable].mean().unstack()
    result   = []
    for city in CITIES:
        row = {'city': city, 'values': []}
        for month in range(1, 13):
            val = pivot.loc[city, month] if city in pivot.index and month in pivot.columns else None
            row['values'].append(round(float(val), 2) if val is not None else None)
        result.append(row)
    return {
        'variable': variable, 'months': list(range(1, 13)),
        'data': result,
        'month_labels': ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    }


def handle_seasonal_comparison(params):
    variable = params.get('variable', ['temperature'])[0]
    city     = params.get('city',     ['Lahore'])[0]
    result   = {'city': city, 'variable': variable, 'seasons': []}
    for season in SEASONS:
        data = df[(df['city'] == city) & (df['season'] == season)][variable].dropna()
        if len(data) > 0:
            iqr = data.quantile(0.75) - data.quantile(0.25)
            result['seasons'].append({
                'season':      season,
                'q1':          round(float(data.quantile(0.25)), 2),
                'median':      round(float(data.median()), 2),
                'q3':          round(float(data.quantile(0.75)), 2),
                'whisker_low': round(float(max(data.min(), data.quantile(0.25) - 1.5*iqr)), 2),
                'whisker_high':round(float(min(data.max(), data.quantile(0.75) + 1.5*iqr)), 2),
                'mean':        round(float(data.mean()), 2),
                'count':       len(data),
            })
    return result


def handle_annual_trend(params):
    variable = params.get('variable', ['temperature'])[0]
    annual   = df.groupby(['city', 'year'])[variable].mean().reset_index()
    result   = {'variable': variable, 'series': []}
    for city in CITIES:
        city_data = annual[annual['city'] == city]
        result['series'].append({
            'city': city,
            'data': [{'year': int(r['year']), 'value': round(float(r[variable]), 3)}
                     for _, r in city_data.iterrows()]
        })
    return result


def handle_ai_forecast(params):
    """Fetch real weather from Open-Meteo + Groq AI summary"""
    city = params.get('city', ['Lahore'])[0]

    if city not in CITY_COORDS:
        return {'error': f'City {city} not supported'}

    lat, lon = CITY_COORDS[city]

    # Open-Meteo — free, no API key needed
    url = (
        f"https://api.open-meteo.com/v1/forecast?"
        f"latitude={lat}&longitude={lon}"
        f"&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,"
        f"wind_speed_10m_max,relative_humidity_2m_max,weather_code"
        f"&past_days=7&forecast_days=3"
        f"&timezone=Asia%2FKarachi"
    )

    try:
        with urllib.request.urlopen(url, timeout=10) as r:
            weather_data = json.load(r)
    except Exception as e:
        return {'error': f'Weather data unavailable: {str(e)}'}

    daily = weather_data['daily']
    dates = daily['time']

    # Last 3 entries = 3-day forecast
    forecast = []
    for i in range(-3, 0):
        forecast.append({
            'date':     dates[i],
            'temp_max': daily['temperature_2m_max'][i],
            'temp_min': daily['temperature_2m_min'][i],
            'rainfall': daily['precipitation_sum'][i],
            'wind':     daily['wind_speed_10m_max'][i],
            'humidity': daily['relative_humidity_2m_max'][i],
            'weathercode': daily['weather_code'][i],
        })

    # Historical last 7 days for context
    historical = []
    for i in range(-10, -3):
        historical.append({
            'date':     dates[i],
            'temp_max': daily['temperature_2m_max'][i],
            'temp_min': daily['temperature_2m_min'][i],
            'rainfall': daily['precipitation_sum'][i],
        })

    # Groq AI summary
    forecast_text = "\n".join([
        f"{f['date']}: Max {f['temp_max']}°C, Min {f['temp_min']}°C, "
        f"Rain {f['rainfall']}mm, Wind {f['wind']}km/h, Humidity {f['humidity']}%"
        for f in forecast
    ])

    try:
        ai_summary = groq_chat(
            f"You are a weather forecaster for Pakistan. Give a friendly 3-sentence forecast "
            f"summary for {city} based on this data:\n{forecast_text}\n"
            f"Mention what to wear/expect each day. Keep it practical and concise."
        )
    except Exception as e:
        ai_summary = f"AI summary unavailable: {str(e)}"

    return {
        'city':       city,
        'forecast':   forecast,
        'historical': historical,
        'ai_summary': ai_summary,
        'source':     'Open-Meteo (real-time)',
    }


# ── Router ────────────────────────────────────────────────────────────────────
ROUTES = {
    '/api/overview':               handle_overview,
    '/api/descriptive':            handle_descriptive,
    '/api/all_descriptive':        handle_all_descriptive,
    '/api/timeseries':             handle_timeseries,
    '/api/multi_city_timeseries':  handle_multi_city_timeseries,
    '/api/distribution':           handle_distribution,
    '/api/rainfall_probability':   handle_rainfall_probability,
    '/api/correlation':            handle_correlation,
    '/api/regression':             handle_regression,
    '/api/heatmap':                handle_heatmap,
    '/api/seasonal_comparison':    handle_seasonal_comparison,
    '/api/annual_trend':           handle_annual_trend,
    '/api/ai_forecast':            handle_ai_forecast,
}


class APIHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format, *args): pass

    def send_json(self, data, status=200):
        body = json.dumps(data, default=str).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type',  'application/json')
        self.send_header('Content-Length', len(body))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(parsed.query)
        path   = parsed.path

        if path in ROUTES:
            try:
                result = ROUTES[path](params)
                self.send_json({'status': 'ok', 'data': result})
            except Exception as e:
                self.send_json({'status': 'error', 'message': str(e)}, 500)
        elif path == '/api/health':
            self.send_json({'status': 'ok', 'rows': len(df), 'cities': CITIES})
        elif path == '/api/cities':
            self.send_json({'data': CITIES})
        elif path == '/api/variables':
            self.send_json({'data': VARIABLES})
        else:
            self.send_json({'status': 'error', 'message': 'Not found'}, 404)


if __name__ == '__main__':
    PORT   = 8765
    server = http.server.HTTPServer(('localhost', PORT), APIHandler)
    print(f'MeteoPK API running on http://localhost:{PORT}')
    print(f'Dataset: {len(df)} records | Cities: {", ".join(CITIES)}')
    server.serve_forever()
