const NotificationService = require('../services/notificationService');
const db = require('../config/db');

// @desc    Get all notifications for current user
// @route   GET /api/notifications
// @access  Private
const getMyNotifications = async (req, res, next) => {
    try {
        if (req.user.role === 'farmer') {
            try {
                await NotificationService.syncHistoryForFarmer(req.user.id);
            } catch (syncErr) {
                console.error('syncHistoryForFarmer:', syncErr.message);
            }
        }
        const notifications = await NotificationService.getUserNotifications(req.user.id);
        res.json(notifications);
    } catch (error) {
        next(error);
    }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markRead = async (req, res, next) => {
    try {
        const notification = await NotificationService.markAsRead(req.params.id, req.user.id);
        if (!notification) {
            res.status(404);
            throw new Error('Notification not found');
        }
        res.json(notification);
    } catch (error) {
        next(error);
    }
};

// @desc    Get notification preferences
// @route   GET /api/notifications/preferences
// @access  Private
const getPreferences = async (req, res, next) => {
    try {
        const prefs = await NotificationService.getPrefs(req.user.id);
        res.json({ success: true, data: prefs });
    } catch (error) {
        next(error);
    }
};

// @desc    Update notification preferences
// @route   PUT /api/notifications/preferences
// @access  Private
const updatePreferences = async (req, res, next) => {
    const {
        weather_enabled,
        irrigation_enabled,
        disease_enabled,
        market_enabled,
        sms_critical_enabled
    } = req.body;

    try {
        // Ensures table and default row exist on older databases
        await NotificationService.getPrefs(req.user.id);

        // Upsert via insert-on-conflict
        const result = await db.query(
            `INSERT INTO user_notification_preferences
                (user_id, weather_enabled, irrigation_enabled, disease_enabled, market_enabled, sms_critical_enabled, updated_at)
             VALUES
                ($1,
                 COALESCE($2, TRUE),
                 COALESCE($3, TRUE),
                 COALESCE($4, TRUE),
                 COALESCE($5, TRUE),
                 COALESCE($6, TRUE),
                 NOW())
             ON CONFLICT (user_id) DO UPDATE SET
                 weather_enabled = COALESCE(EXCLUDED.weather_enabled, user_notification_preferences.weather_enabled),
                 irrigation_enabled = COALESCE(EXCLUDED.irrigation_enabled, user_notification_preferences.irrigation_enabled),
                 disease_enabled = COALESCE(EXCLUDED.disease_enabled, user_notification_preferences.disease_enabled),
                 market_enabled = COALESCE(EXCLUDED.market_enabled, user_notification_preferences.market_enabled),
                 sms_critical_enabled = COALESCE(EXCLUDED.sms_critical_enabled, user_notification_preferences.sms_critical_enabled),
                 updated_at = NOW()
             RETURNING *`,
            [
                req.user.id,
                weather_enabled,
                irrigation_enabled,
                disease_enabled,
                market_enabled,
                sms_critical_enabled
            ]
        );

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

module.exports = { getMyNotifications, markRead, getPreferences, updatePreferences };
