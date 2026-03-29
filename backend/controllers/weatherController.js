const { fetchCurrentWeather, fetchDailyForecast } = require('../services/weatherService');

// @desc    Get current weather from Open-Meteo
// @route   GET /api/weather?lat=...&lon=...
// @access  Public
const getWeather = async (req, res) => {
    const { lat, lon } = req.query;
    const parsedLat = Number(lat);
    const parsedLon = Number(lon);

    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLon)) {
        return res.status(400).json({
            success: false,
            error: 'Valid latitude and longitude are required',
        });
    }

    if (parsedLat < -90 || parsedLat > 90 || parsedLon < -180 || parsedLon > 180) {
        return res.status(400).json({
            success: false,
            error: 'Latitude or longitude out of range',
        });
    }

    try {
        const data = await fetchCurrentWeather(parsedLat, parsedLon);
        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        const message = error?.message || 'Failed to fetch weather';
        const status = /invalid/i.test(message) ? 400 : 503;
        return res.status(status).json({
            success: false,
            error: message,
        });
    }
};

// @desc    Get 7-day forecast from Open-Meteo
// @route   GET /api/weather/forecast?lat=...&lon=...
// @access  Public
const getForecast = async (req, res) => {
    const { lat, lon } = req.query;
    const parsedLat = Number(lat);
    const parsedLon = Number(lon);

    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLon)) {
        return res.status(400).json({
            success: false,
            error: 'Valid latitude and longitude are required',
        });
    }

    if (parsedLat < -90 || parsedLat > 90 || parsedLon < -180 || parsedLon > 180) {
        return res.status(400).json({
            success: false,
            error: 'Latitude or longitude out of range',
        });
    }

    try {
        const daily = await fetchDailyForecast(parsedLat, parsedLon);
        return res.status(200).json({
            success: true,
            daily,
        });
    } catch (error) {
        const message = error?.message || 'Failed to fetch forecast';
        const status = /invalid/i.test(message) ? 400 : 503;
        return res.status(status).json({
            success: false,
            error: message,
        });
    }
};

module.exports = { getWeather, getForecast };
