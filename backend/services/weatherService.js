const axios = require('axios');

// Simple in-memory cache for weather data
const weatherCache = {
    current: new Map(),
    forecast: new Map(),
    daily: new Map(),
};

const CACHE_DURATION_MS = 10 * 60 * 1000; // 10 minutes

const getCachedData = (cacheMap, key) => {
    const cached = cacheMap.get(key);
    if (cached && (Date.now() - cached.timestamp < CACHE_DURATION_MS)) {
        return cached.data;
    }
    return null;
};

const setCachedData = (cacheMap, key, data) => {
    cacheMap.set(key, { data, timestamp: Date.now() });
};

const fetchCurrentWeather = async (lat, lon) => {
    const cacheKey = `${lat},${lon}`;
    const cached = getCachedData(weatherCache.current, cacheKey);
    if (cached) return cached;

    try {
        let response;
        try {
            response = await axios.get('https://api.open-meteo.com/v1/forecast', {
                params: {
                    latitude: lat,
                    longitude: lon,
                    current_weather: true,
                    hourly: 'relativehumidity_2m,precipitation_probability',
                    forecast_days: 1,
                    timezone: 'auto',
                },
                timeout: 10000,
            });
        } catch (e) {
            response = await axios.get('https://api.open-meteo.com/v1/forecast', {
                params: {
                    latitude: lat,
                    longitude: lon,
                    current_weather: true,
                    timezone: 'auto',
                },
                timeout: 10000,
            });
        }

        const current = response?.data?.current_weather;
        if (!current) {
            throw new Error('Open-Meteo returned empty current weather');
        }

        const rh = response?.data?.hourly?.relativehumidity_2m;
        const rainProb = response?.data?.hourly?.precipitation_probability;
        const idx = 0;
        const humidity = Array.isArray(rh) && Number.isFinite(Number(rh[idx])) ? Math.round(Number(rh[idx])) : null;
        const precipProb = Array.isArray(rainProb) && Number.isFinite(Number(rainProb[idx])) ? Math.round(Number(rainProb[idx])) : null;

        const result = {
            temperature: current.temperature,
            windspeed: current.windspeed,
            weathercode: current.weathercode,
            time: current.time,
            relative_humidity: humidity,
            precipitation_probability: precipProb,
        };
        setCachedData(weatherCache.current, cacheKey, result);
        return result;
    } catch (error) {
        const status = error?.response?.status;
        if (status === 400) throw new Error('Invalid weather coordinates');
        if (status === 429) throw new Error('Weather service rate limit exceeded');
        if (status >= 500) throw new Error('Weather service unavailable');
        throw new Error(error?.message || 'Failed to fetch weather');
    }
};

const fetchForecast = async (lat, lon) => {
    const cacheKey = `${lat},${lon}`;
    const cached = getCachedData(weatherCache.forecast, cacheKey);
    if (cached) return cached;

    try {
        const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
            params: {
                latitude: lat,
                longitude: lon,
                hourly: 'precipitation',
                forecast_days: 7,
                timezone: 'auto',
            },
            timeout: 10000,
        });

        const times = response?.data?.hourly?.time || [];
        const precipitations = response?.data?.hourly?.precipitation || [];
        const list = [];

        for (let i = 0; i < times.length; i += 3) {
            const dtMs = Date.parse(times[i]);
            if (!Number.isFinite(dtMs)) continue;

            const p0 = Number(precipitations[i] ?? 0);
            const p1 = Number(precipitations[i + 1] ?? 0);
            const p2 = Number(precipitations[i + 2] ?? 0);
            const total3h = (Number.isFinite(p0) ? p0 : 0) + (Number.isFinite(p1) ? p1 : 0) + (Number.isFinite(p2) ? p2 : 0);

            list.push({
                dt: Math.floor(dtMs / 1000),
                rain: {
                    '3h': total3h,
                },
            });
        }

        const result = { list };
        setCachedData(weatherCache.forecast, cacheKey, result);
        return result;
    } catch (error) {
        const status = error?.response?.status;
        if (status === 400) throw new Error('Invalid weather coordinates');
        if (status === 429) throw new Error('Weather service rate limit exceeded');
        if (status >= 500) throw new Error('Weather service unavailable');
        throw new Error(error?.message || 'Failed to fetch forecast');
    }
};

const fetchDailyForecast = async (lat, lon) => {
    const cacheKey = `${lat},${lon}`;
    const cached = getCachedData(weatherCache.daily, cacheKey);
    if (cached) return cached;

    try {
        const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
            params: {
                latitude: lat,
                longitude: lon,
                daily: 'weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max',
                forecast_days: 7,
                timezone: 'auto',
            },
            timeout: 10000,
        });

        const daily = response?.data?.daily;
        if (!daily || !Array.isArray(daily.time)) {
            throw new Error('Open-Meteo returned empty daily forecast');
        }

        const out = daily.time.slice(0, 7).map((date, i) => ({
            date,
            weathercode: daily.weathercode?.[i] ?? null,
            temp_max: daily.temperature_2m_max?.[i] ?? null,
            temp_min: daily.temperature_2m_min?.[i] ?? null,
            precipitation_mm: daily.precipitation_sum?.[i] ?? null,
            windspeed_max: daily.windspeed_10m_max?.[i] ?? null,
        }));

        setCachedData(weatherCache.daily, cacheKey, out);
        return out;
    } catch (error) {
        const status = error?.response?.status;
        if (status === 400) throw new Error('Invalid weather coordinates');
        if (status === 429) throw new Error('Weather service rate limit exceeded');
        if (status >= 500) throw new Error('Weather service unavailable');
        throw new Error(error?.message || 'Failed to fetch daily forecast');
    }
};

module.exports = { fetchCurrentWeather, fetchForecast, fetchDailyForecast };
