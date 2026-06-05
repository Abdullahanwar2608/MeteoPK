// utils/api.js — centralized API calls to Python backend

const BASE = 'http://localhost:8765/api';

export const API = {
  async get(endpoint, params = {}) {
    const qs = new URLSearchParams(params).toString();
    const url = `${BASE}${endpoint}${qs ? '?' + qs : ''}`;
    const res = await fetch(url);
    const json = await res.json();
    if (json.status === 'error') throw new Error(json.message);
    return json.data;
  }
};

export const CITIES = ['Faisalabad','Hyderabad','Islamabad','Karachi','Lahore','Multan','Peshawar','Quetta'];
export const VARIABLES = ['temperature','humidity','rainfall','wind_speed','pressure'];
export const VAR_LABELS = {
  temperature: 'Temperature (°C)',
  humidity: 'Humidity (%)',
  rainfall: 'Rainfall (mm)',
  wind_speed: 'Wind Speed (km/h)',
  pressure: 'Pressure (hPa)',
};
export const CITY_COLORS = {
  Karachi:    '#000000',
  Lahore:     '#222222',
  Islamabad:  '#444444',
  Peshawar:   '#666666',
  Quetta:     '#888888',
  Multan:     '#aaaaaa',
  Faisalabad: '#bbbbbb',
  Hyderabad:  '#cccccc',
};
export const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const SEASON_COLORS = {
  Winter: '#aaaaaa',
  Spring: '#888888',
  Summer: '#444444',
  Monsoon: '#000000',
};
