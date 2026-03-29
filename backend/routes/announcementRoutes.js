const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { protect } = require('../middleware/authMiddleware');
const { ensurePlatformAdminTables } = require('../services/platformAdminTables');

// @route GET /api/announcements — active platform notices for any logged-in user
router.get('/', protect, async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const r = await db.query(
      `SELECT id, title, body, type, created_at
       FROM platform_announcements
       WHERE active = TRUE
       ORDER BY created_at DESC
       LIMIT 40`
    );
    res.json(r.rows);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
