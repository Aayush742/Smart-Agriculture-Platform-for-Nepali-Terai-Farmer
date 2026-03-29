const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const {
  getIrrigationRecommendation,
  createIrrigationLog,
  getMyIrrigationLogs,
  getIrrigationSchedule
} = require('../controllers/irrigationController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

router.get('/recommendation/:farmId', protect, authorize('farmer'), getIrrigationRecommendation);

router.post(
  '/log',
  protect,
  authorize('farmer'),
  [
    body('logged_at').notEmpty().withMessage('logged_at is required (YYYY-MM-DD)'),
    body('method').optional().isIn(['drip', 'flood', 'sprinkler', 'other']),
    body('notes').optional().isString(),
    body('crop_id').optional().isNumeric(),
    validate,
  ],
  createIrrigationLog
);

router.get('/logs/me', protect, authorize('farmer'), getMyIrrigationLogs);

router.get(
  '/schedule/:farmId',
  protect,
  authorize('farmer'),
  [param('farmId').isNumeric().withMessage('Invalid farmId'), validate],
  getIrrigationSchedule
);

module.exports = router;
