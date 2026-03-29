const db = require('../config/db');
const IrrigationService = require('../services/irrigationService');
const { fetchForecast } = require('../services/weatherService');
const NotificationService = require('../services/notificationService');

const toISODate = (d) => {
    const dt = new Date(d);
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
};

// @desc    Get irrigation recommendation for a farm
// @route   GET /api/irrigation/recommendation/:farmId
// @access  Private
const getIrrigationRecommendation = async (req, res, next) => {
    const { farmId } = req.params;

    try {
        // 1. Get Farm and Crop Data
        const farmResult = await db.query(
            `SELECT f.*, c.name as crop_name, c.variety 
       FROM farms f 
       JOIN crops c ON f.current_crop_id = c.id 
       WHERE f.id = $1 AND f.farmer_id = $2`,
            [farmId, req.user.id]
        );

        const farm = farmResult.rows[0];
        if (!farm) {
            res.status(404);
            throw new Error('Farm not found or not owned by you');
        }

        // 2. Get Weather Forecast
        const forecast = await fetchForecast(farm.latitude, farm.longitude);

        // Calculate total expected rain in next 24h from forecast (3h intervals)
        let rainfall24h = 0;
        for (let i = 0; i < 8; i++) { // next 24 hours (8 * 3h)
            if (forecast.list[i].rain) {
                rainfall24h += forecast.list[i].rain['3h'] || 0;
            }
        }

        // 3. Growth Stage Mockup (In a real app, this would be calculated from planting_date)
        const growthStage = 'Vegetative';

        // 4. Run Logic
        const settingsResult = await db.query("SELECT value FROM system_settings WHERE key = 'weather_rain_threshold'");
        const rainThreshold = settingsResult.rows.length > 0 ? parseFloat(settingsResult.rows[0].value) : 50;

        const result = IrrigationService.getRecommendation({
            cropType: farm.crop_name,
            soilType: farm.soil_type || 'Loamy',
            growthStage,
            rainfallForecast24h: rainfall24h,
            rainThreshold // Injecting dynamic threshold
        });

        // 5. Store Recommendation and Notify
        const recommendationText = `${result.recommendation}: ${result.reason}`;
        await NotificationService.notify({
            userId: req.user.id,
            type: 'irrigation',
            content: recommendationText,
            isCritical: false
        });

        const storedRec = await db.query(
            `INSERT INTO irrigation_recommendations (farm_id, recommendation_text) 
       VALUES ($1, $2) RETURNING *`,
            [farmId, recommendationText]
        );

        res.json({
            farm_id: farmId,
            logic_output: result,
            logged_at: storedRec.rows[0].created_at
        });

    } catch (error) {
        next(error);
    }
};

// @desc    Create manual irrigation log
// @route   POST /api/irrigation/log
// @access  Private (Farmer)
const createIrrigationLog = async (req, res, next) => {
    const { logged_at, method = 'other', notes = null, crop_id = null } = req.body;
    try {
        const dateStr = toISODate(logged_at);
        const result = await db.query(
            `INSERT INTO irrigation_logs (farmer_id, crop_id, logged_at, method, notes)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [req.user.id, crop_id, dateStr, method, notes]
        );

        await NotificationService.notify({
            userId: req.user.id,
            type: 'irrigation',
            content: `Irrigation logged: ${dateStr} (${method})`,
            isCritical: false
        });

        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

// @desc    Get my irrigation logs
// @route   GET /api/irrigation/logs/me
// @access  Private (Farmer)
const getMyIrrigationLogs = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT il.*, c.name AS crop_name
             FROM irrigation_logs il
             LEFT JOIN crops c ON il.crop_id = c.id
             WHERE il.farmer_id = $1
             ORDER BY il.logged_at DESC`,
            [req.user.id]
        );
        res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (error) {
        next(error);
    }
};

// @desc    Get recommended irrigation schedule for a farm (next 14 days)
// @route   GET /api/irrigation/schedule/:farmId
// @access  Private (Farmer)
const getIrrigationSchedule = async (req, res, next) => {
    const { farmId } = req.params;
    try {
        const farmResult = await db.query(
            `SELECT f.*, c.name as crop_name, c.variety
             FROM farms f
             LEFT JOIN crops c ON f.current_crop_id = c.id
             WHERE f.id = $1 AND f.farmer_id = $2`,
            [farmId, req.user.id]
        );

        const farm = farmResult.rows[0];
        if (!farm) {
            res.status(404);
            throw new Error('Farm not found or not owned by you');
        }

        // Use forecast to decide "recommended days" (simple rule):
        // - If forecast rain in a day >= 8mm => not recommended that day
        // - Otherwise recommend every N days depending on soil type
        const forecast = await fetchForecast(farm.latitude, farm.longitude);
        const soil = (farm.soil_type || 'loamy').toLowerCase();
        const cadenceDays = soil === 'sandy' ? 2 : soil === 'clay' ? 4 : 3;

        const now = new Date();
        const days = [];
        for (let i = 0; i < 14; i++) {
            const date = new Date(now);
            date.setDate(now.getDate() + i);
            const iso = toISODate(date);

            // Approx daily rainfall using 3h forecast buckets for that calendar day
            let dailyRain = 0;
            if (forecast?.list?.length) {
                for (const item of forecast.list) {
                    const itemDate = new Date(item.dt * 1000);
                    if (toISODate(itemDate) === iso && item.rain) {
                        dailyRain += item.rain['3h'] || 0;
                    }
                }
            }

            const isRecommendedByCadence = i % cadenceDays === 0;
            const recommended = isRecommendedByCadence && dailyRain < 8;

            days.push({
                date: iso,
                recommended,
                dailyRainMm: Math.round(dailyRain * 10) / 10,
                reason: recommended
                    ? 'Cadence + low rain forecast'
                    : (dailyRain >= 8 ? 'Rain expected' : 'Not a cadence day'),
            });
        }

        res.json({
            success: true,
            farm: { id: farm.id, crop_name: farm.crop_name, soil_type: farm.soil_type },
            schedule: days,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getIrrigationRecommendation,
    createIrrigationLog,
    getMyIrrigationLogs,
    getIrrigationSchedule
};
