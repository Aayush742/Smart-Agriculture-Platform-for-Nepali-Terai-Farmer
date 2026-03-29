const express = require('express');
const router = express.Router();
const db = require('../config/db');

// @desc    Get system status
// @route   GET /api/status
// @access  Public
router.get('/status', async (req, res, next) => {
    try {
        const result = await db.query('SELECT NOW()');
        res.json({
            status: 'success',
            message: 'Smart Agriculture API is healthy',
            db_time: result.rows[0].now,
            environment: process.env.NODE_ENV || 'development'
        });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
