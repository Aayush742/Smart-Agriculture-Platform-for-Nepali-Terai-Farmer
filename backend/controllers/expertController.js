const db = require('../config/db');
const NotificationService = require('../services/notificationService');

// @desc    Get all farmers for Extension Officer
// @route   GET /api/expert/farmers
// @access  Private (Extension Officer/Admin)
const getAllFarmers = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT u.id, u.name, u.phone, fp.location_details, 
              (SELECT count(*) FROM farms WHERE farmer_id = u.id) as farm_count
       FROM users u
       LEFT JOIN farmer_profiles fp ON u.id = fp.user_id
       WHERE u.role = 'farmer'
       ORDER BY u.name ASC`
        );
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

// @desc    Get detailed farmer profile
// @route   GET /api/expert/farmer/:id
// @access  Private (Extension Officer/Admin)
const getFarmerDetail = async (req, res, next) => {
    const farmerId = req.params.id;

    try {
        const userResult = await db.query(
            'SELECT id, name, phone, role FROM users WHERE id = $1 AND role = $2',
            [farmerId, 'farmer']
        );

        if (userResult.rows.length === 0) {
            res.status(404);
            throw new Error('Farmer not found');
        }

        const farmsResult = await db.query(
            `SELECT f.*, c.name as crop_name 
       FROM farms f 
       LEFT JOIN crops c ON f.current_crop_id = c.id 
       WHERE f.farmer_id = $1`,
            [farmerId]
        );
        const scansResult = await db.query(
            `SELECT dc.*, c.name as crop_name 
             FROM disease_cases dc
             LEFT JOIN crops c ON dc.crop_id = c.id
             WHERE dc.farmer_id = $1
             ORDER BY dc.created_at DESC`,
            [farmerId]
        );

        res.json({
            profile: userResult.rows[0],
            farms: farmsResult.rows,
            scans: scansResult.rows
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Send manual advisory to farmer
// @route   POST /api/expert/advise
// @access  Private (Extension Officer/Admin)
const sendManualAdvisory = async (req, res, next) => {
    const { farmerId, content, isCritical } = req.body;

    if (!farmerId || !content) {
        res.status(400);
        return next(new Error('Farmer ID and content are required'));
    }

    try {
        const notification = await NotificationService.notify({
            userId: farmerId,
            type: 'expert_advisory',
            content,
            isCritical: isCritical || false
        });

        res.status(201).json({
            success: true,
            data: notification,
            message: 'Advisory sent successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get system reports (Usage stats)
// @route   GET /api/expert/reports
// @access  Private (Extension Officer/Admin)
const getSystemReports = async (req, res, next) => {
    try {
        const totalFarmers = await db.query("SELECT count(*) FROM users WHERE role = 'farmer'");
        const totalFarms = await db.query("SELECT count(*) FROM farms");
        const alertsCount = await db.query("SELECT count(*) FROM notifications WHERE type = 'weather'");
        const recommendationsCount = await db.query("SELECT count(*) FROM irrigation_recommendations");

        res.json({
            farmers_count: parseInt(totalFarmers.rows[0].count),
            farms_count: parseInt(totalFarms.rows[0].count),
            weather_alerts_sent: parseInt(alertsCount.rows[0].count),
            irrigation_recommendations_served: parseInt(recommendationsCount.rows[0].count),
            generated_at: new Date()
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get dashboard analytics (Trends, Leaderboard, Risk)
// @route   GET /api/expert/stats
// @access  Private (Extension Officer/Admin)
const getDashboardStats = async (req, res, next) => {
    try {
        // 1. Weekly Trends (Last 7 days)
        const trends = await db.query(`
            SELECT 
                to_char(created_at, 'YYYY-MM-DD') as date,
                count(*) as count
            FROM disease_cases
            WHERE created_at > NOW() - INTERVAL '7 days'
            GROUP BY date
            ORDER BY date ASC
        `);

        // 2. Disease Leaderboard (Top 5)
        const leaderboard = await db.query(`
            SELECT 
                crop_id,
                diagnosis->>'disease' as disease_name,
                count(*) as total
            FROM disease_cases
            GROUP BY crop_id, disease_name
            ORDER BY total DESC
            LIMIT 5
        `);

        // 3. Recently Resolved
        const recentResolved = await db.query(`
            SELECT id, farmer_id, resolution_notes, resolved_at
            FROM disease_cases
            WHERE status = 'resolved'
            ORDER BY resolved_at DESC
            LIMIT 5
        `);

        // 4. Summaries
        const summary = await db.query(`
            SELECT 
                (SELECT count(*) FROM disease_cases WHERE status = 'open') as open_cases,
                (SELECT count(*) FROM disease_cases WHERE is_expert_verified = true) as verified_cases,
                (SELECT count(*) FROM users WHERE role = 'farmer') as total_farmers
        `);

        res.json({
            trends: trends.rows,
            leaderboard: leaderboard.rows,
            recentResolved: recentResolved.rows,
            summary: summary.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Broadcast message to all farmers in a district
// @route   POST /api/expert/broadcast
// @access  Private (Extension Officer/Admin)
const broadcastAdvisory = async (req, res, next) => {
    const { district, content, isCritical } = req.body;

    if (!district || !content) {
        res.status(400);
        return next(new Error('District and content are required'));
    }

    try {
        // Find all farmers in this district
        const farmers = await db.query(`
            SELECT user_id 
            FROM farmer_profiles 
            WHERE location_details->>'district' ILIKE $1
        `, [`%${district}%`]);

        const notifications = await Promise.all(
            farmers.rows.map(f => NotificationService.notify({
                userId: f.user_id,
                type: 'expert_advisory',
                content,
                isCritical: isCritical || false
            }))
        );

        res.status(201).json({
            success: true,
            count: notifications.length,
            message: `Broadcast sent to ${notifications.length} farmers in ${district}`
        });
    } catch (error) {
        next(error);
    }
};

const getRiskAlerts = async (req, res) => {
    try {
        const weatherService = require('../services/weatherService');
        // Major Terai districts coordinates
        const districts = [
            { name: 'Parsa', lat: 27.0, lon: 84.8 },
            { name: 'Morang', lat: 26.6, lon: 87.4 },
            { name: 'Rupandehi', lat: 27.5, lon: 83.4 }
        ];

        const alerts = [];
        for (const d of districts) {
            try {
                const weather = await weatherService.fetchCurrentWeather(d.lat, d.lon);
                // Simple logic: High humidity (>80% implied by certain weather codes or temp/precip) 
                // and temp between 15-25C is high risk for fungal diseases like Blight
                let risk = 'Low';
                let reason = 'Normal conditions';

                if (weather.temperature > 15 && weather.temperature < 26) {
                    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(weather.weathercode)) {
                        risk = 'High';
                        reason = 'High humidity and optimal temperature for fungal growth (Blight/Rust)';
                    } else if (weather.temperature > 20) {
                        risk = 'Medium';
                        reason = 'Increasing temperature may favor pest reproduction';
                    }
                }

                alerts.push({
                    district: d.name,
                    risk,
                    reason,
                    temp: weather.temperature,
                    code: weather.weathercode
                });
            } catch (err) {
                console.error(`Failed weather for ${d.name}`, err);
            }
        }
        res.json(alerts);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to generate risk alerts' });
    }
};

const getExpertNotifications = async (req, res, next) => {
    try {
        const isAdmin = req.user.role === 'admin';
        const params = [];
        let assignFilter = '';
        if (!isAdmin) {
            params.push(req.user.id);
            assignFilter = ` AND dc.assigned_officer_id = $${params.length}`;
        }
        params.push(10);
        const limitIdx = params.length;
        const result = await db.query(
            `
            SELECT 
                dc.id, 
                dc.created_at, 
                dc.severity,
                dc.crop_id,
                dc.diagnosis->>'disease' as disease_name,
                u.name as farmer_name,
                u.phone as farmer_phone,
                c.name as crop_name
            FROM disease_cases dc
            JOIN users u ON dc.farmer_id = u.id
            LEFT JOIN crops c ON dc.crop_id = c.id
            WHERE dc.status = 'open'${assignFilter}
            ORDER BY dc.created_at DESC
            LIMIT $${limitIdx}
        `,
            params
        );
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllFarmers,
    getFarmerDetail,
    sendManualAdvisory,
    getSystemReports,
    getDashboardStats,
    broadcastAdvisory,
    getRiskAlerts,
    getExpertNotifications
};
