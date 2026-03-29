const db = require('../config/db');
const SMSService = require('./smsService');

class NotificationService {
    static async ensureNotificationTables() {
        // Make notification flow resilient on older DBs/missing migrations
        await db.query(`
            CREATE TABLE IF NOT EXISTS notifications (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                type VARCHAR(50) NOT NULL,
                status VARCHAR(20) NOT NULL DEFAULT 'unread',
                content TEXT NOT NULL,
                sent_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            ALTER TABLE notifications ADD COLUMN IF NOT EXISTS source_ref VARCHAR(220)
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS user_notification_preferences (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
                weather_enabled BOOLEAN NOT NULL DEFAULT TRUE,
                irrigation_enabled BOOLEAN NOT NULL DEFAULT TRUE,
                disease_enabled BOOLEAN NOT NULL DEFAULT TRUE,
                market_enabled BOOLEAN NOT NULL DEFAULT TRUE,
                sms_critical_enabled BOOLEAN NOT NULL DEFAULT TRUE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            )
        `);
    }

    /** Stable ORDER BY — avoids rows with NULL created_at sorting above real alerts */
    static async getNotificationOrderClause() {
        const result = await db.query(
            `SELECT column_name
             FROM information_schema.columns
             WHERE table_name = 'notifications'
               AND column_name IN ('created_at', 'sent_at')`
        );
        const names = new Set(result.rows.map((r) => r.column_name));
        if (names.has('sent_at') && names.has('created_at')) {
            return 'COALESCE(sent_at, created_at) DESC NULLS LAST';
        }
        if (names.has('sent_at')) return 'sent_at DESC NULLS LAST';
        if (names.has('created_at')) return 'created_at DESC NULLS LAST';
        return 'id DESC';
    }

    static async getPrefs(userId) {
        await NotificationService.ensureNotificationTables();

        const result = await db.query(
            `SELECT *
             FROM user_notification_preferences
             WHERE user_id = $1`,
            [userId]
        );
        if (result.rows.length > 0) return result.rows[0];

        // Create defaults if missing
        const created = await db.query(
            `INSERT INTO user_notification_preferences (user_id)
             VALUES ($1)
             RETURNING *`,
            [userId]
        );
        return created.rows[0];
    }

    /**
     * Create a notification and optionally send SMS
     * @param {Object} data - { userId, type, content, isCritical, force }
     */
    static async notify(data) {
        const { userId, type, content, isCritical = false, force = false, sourceRef = null } = data;

        try {
            await NotificationService.ensureNotificationTables();

            if (sourceRef) {
                const dup = await db.query(
                    'SELECT * FROM notifications WHERE user_id = $1 AND source_ref = $2 LIMIT 1',
                    [userId, sourceRef]
                );
                if (dup.rows.length > 0) {
                    return dup.rows[0];
                }
            }

            const prefs = await NotificationService.getPrefs(userId);

            const typeKey = String(type || '').toLowerCase();
            // "market" must not fall through to the generic branch (that branch excludes "market" and would block when market_enabled is false).
            let enabled = false;
            if (typeKey.includes('weather')) enabled = !!prefs.weather_enabled;
            else if (typeKey.includes('irrigation')) enabled = !!prefs.irrigation_enabled;
            else if (typeKey.includes('disease')) enabled = !!prefs.disease_enabled;
            else if (typeKey.includes('market')) enabled = !!prefs.market_enabled;
            else enabled = true; // order, system, expert, etc.

            if (!enabled && !force) {
                return null;
            }

            const refCol = sourceRef ? ', source_ref' : '';
            const refVal = sourceRef ? ', $4' : '';
            const params = sourceRef ? [userId, type, content, sourceRef] : [userId, type, content];

            const result = await db.query(
                `INSERT INTO notifications (user_id, type, content${refCol}) VALUES ($1, $2, $3${refVal}) RETURNING *`,
                params
            );

            // 2. If Critical, send SMS
            if (isCritical && prefs.sms_critical_enabled) {
                // Fetch user phone number
                const userResult = await db.query('SELECT phone FROM users WHERE id = $1', [userId]);
                if (userResult.rows.length > 0) {
                    const phone = userResult.rows[0].phone;
                    await SMSService.sendSMS(phone, `[AGRI-ALERT] ${content}`);
                }
            }

            return result.rows[0];
        } catch (error) {
            console.error('Notification Service Error:', error);
            // We don't throw here to avoid breaking the calling flow (e.g. weather fetch)
        }
    }

    /**
     * Insert summary rows from sale_requests + orders so farmers see past activity in Alerts.
     * Idempotent via source_ref (hist:sale:* / hist:order:*).
     */
    static async syncHistoryForFarmer(userId) {
        await NotificationService.ensureNotificationTables();

        const saleRows = await db.query(
            `SELECT id, commodity, quantity, unit, status, total_expected_amount
             FROM sale_requests WHERE farmer_id = $1 ORDER BY id ASC`,
            [userId]
        );

        for (const sr of saleRows.rows) {
            const ref = `hist:sale_request:${sr.id}`;
            let content = '';
            if (sr.status === 'approved') {
                content = `Your sale request for ${sr.quantity} ${sr.unit} of ${sr.commodity} is approved. Our team will contact you for collection.`;
            } else if (sr.status === 'collected') {
                content = `Your ${sr.commodity} sale was collected. Payment of Rs. ${sr.total_expected_amount} will be processed.`;
            } else if (sr.status === 'cancelled') {
                content = `Your sale request for ${sr.commodity} was cancelled.`;
            } else {
                content = `Sale request #${sr.id}: ${sr.quantity} ${sr.unit} of ${sr.commodity} — status: ${sr.status}.`;
            }

            await db.query(
                `INSERT INTO notifications (user_id, type, content, status, source_ref)
                 SELECT $1, 'market', $2, 'read', $3
                 WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE user_id = $1 AND source_ref = $3)
                   AND NOT EXISTS (
                     SELECT 1 FROM notifications
                     WHERE user_id = $1 AND source_ref LIKE ('sale_status:' || $4::text || ':%')
                   )`,
                [userId, content, ref, sr.id]
            );
        }

        const orderRows = await db.query(
            `SELECT id, total_amount, status, created_at FROM orders WHERE farmer_id = $1 ORDER BY id ASC`,
            [userId]
        );

        for (const o of orderRows.rows) {
            const ref = `hist:order:${o.id}`;
            const content = `Shop order #${o.id} for Rs. ${o.total_amount} — status: ${o.status}.`;
            await db.query(
                `INSERT INTO notifications (user_id, type, content, status, source_ref)
                 SELECT $1, 'order', $2, 'read', $3
                 WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE user_id = $1 AND source_ref = $3)
                   AND NOT EXISTS (
                     SELECT 1 FROM notifications WHERE user_id = $1 AND source_ref = $4
                   )`,
                [userId, content, ref, `order_placed:${o.id}`]
            );
        }
    }

    static async getUserNotifications(userId) {
        await NotificationService.ensureNotificationTables();
        const orderClause = await NotificationService.getNotificationOrderClause();
        const result = await db.query(
            `SELECT * FROM notifications WHERE user_id = $1 ORDER BY ${orderClause}`,
            [userId]
        );
        return result.rows;
    }

    static async markAsRead(notificationId, userId) {
        await NotificationService.ensureNotificationTables();
        const result = await db.query(
            "UPDATE notifications SET status = 'read' WHERE id = $1 AND user_id = $2 RETURNING *",
            [notificationId, userId]
        );
        return result.rows[0];
    }
}

module.exports = NotificationService;
