const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { getMyNotifications, markRead, getPreferences, updatePreferences } = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

router.get('/', protect, getMyNotifications);
router.put('/:id/read', protect, markRead);

router.get('/preferences', protect, getPreferences);
router.put(
  '/preferences',
  protect,
  [
    body('weather_enabled').optional().isBoolean(),
    body('irrigation_enabled').optional().isBoolean(),
    body('disease_enabled').optional().isBoolean(),
    body('market_enabled').optional().isBoolean(),
    body('sms_critical_enabled').optional().isBoolean(),
    validate,
  ],
  updatePreferences
);

module.exports = router;
