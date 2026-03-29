const db = require('../config/db');
const { writeAuditLog } = require('../utils/auditLog');

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = async (req, res, next) => {
    try {
        const result = await db.query(
            'SELECT id, name, phone, email, role, created_at FROM users ORDER BY created_at DESC'
        );
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

// @desc    Update user role
// @route   PUT /api/admin/users/:id/role
// @access  Private (Admin)
const updateUserRole = async (req, res, next) => {
    const { role } = req.body;
    const { id } = req.params;

    if (!['farmer', 'extension_officer', 'admin'].includes(role)) {
        res.status(400);
        return next(new Error('Invalid role'));
    }

    try {
        const result = await db.query(
            'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, role',
            [role, id]
        );

        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('User not found');
        }

        await writeAuditLog({
            userId: req.user.id,
            action: 'admin.user_role_change',
            details: { targetUserId: Number(id), newRole: role },
            ip: req.ip,
        });
        res.json(result.rows[0]);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin)
const deleteUser = async (req, res, next) => {
    const { id } = req.params;

    try {
        // Don't allow admins to delete themselves
        if (req.user.id === parseInt(id)) {
            res.status(400);
            throw new Error('You cannot delete your own admin account');
        }

        const result = await db.query('DELETE FROM users WHERE id = $1 RETURNING id, name', [id]);

        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('User not found');
        }

        await writeAuditLog({
            userId: req.user.id,
            action: 'admin.user_delete',
            details: { deletedUserId: Number(id), deletedName: result.rows[0].name },
            ip: req.ip,
        });
        res.json({ message: 'User deleted successfully', user: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all system settings
// @route   GET /api/admin/settings
// @access  Private (Admin)
const getSettings = async (req, res, next) => {
    try {
        const result = await db.query('SELECT * FROM system_settings');
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

// @desc    Update system setting
// @route   PUT /api/admin/settings/:key
// @access  Private (Admin)
const updateSetting = async (req, res, next) => {
    const { value } = req.body;
    const { key } = req.params;

    try {
        const result = await db.query(
            'UPDATE system_settings SET value = $1, updated_at = NOW() WHERE key = $2 RETURNING *',
            [value, key]
        );

        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('Setting not found');
        }

        res.json(result.rows[0]);
    } catch (error) {
        next(error);
    }
};

// @desc    Add new crop to catalog
// @route   POST /api/admin/crops
// @access  Private (Admin/Expert)
const addCrop = async (req, res, next) => {
    const { name, variety, optimal_ph_min, optimal_ph_max, growth_duration_days } = req.body;

    if (!name || !variety) {
        res.status(400);
        return next(new Error('Name and variety are required'));
    }

    try {
        const result = await db.query(
            'INSERT INTO crops (name, variety, optimal_ph_min, optimal_ph_max, growth_duration_days) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [name, variety, optimal_ph_min || null, optimal_ph_max || null, growth_duration_days || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        next(error);
    }
};

// @desc    Monitor API and DB status
// @route   GET /api/admin/health
// @access  Private (Admin)
const getHealthStatus = async (req, res, next) => {
    try {
        const dbStartTime = Date.now();
        await db.query('SELECT 1');
        const dbLatency = Date.now() - dbStartTime;

        res.json({
            status: 'success',
            timestamp: new Date(),
            services: {
                database: { status: 'connected', latency: `${dbLatency}ms` },
                server: { status: 'running', uptime: process.uptime() }
            }
        });
    } catch (error) {
        res.json({
            status: 'partial_failure',
            services: {
                database: { status: 'disconnected', error: error.message }
            }
        });
    }
};

module.exports = {
    getAllUsers,
    updateUserRole,
    deleteUser,
    getSettings,
    updateSetting,
    addCrop,
    getHealthStatus
};
