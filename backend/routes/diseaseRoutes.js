const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const {
  getAdvisory,
  scanImage,
  escalateCase,
  getAssignedCases,
  resolveCase,
  updateExpertDiagnosis,
  getOutbreakStats,
  getMyCases
} = require('../controllers/diseaseController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/multer');
const validate = require('../middleware/validateMiddleware');

router.post('/advisory', protect, getAdvisory);
router.post('/scan', protect, upload.single('image'), scanImage);

router.post(
  '/escalate',
  protect,
  authorize('farmer'),
  [
    body('crop_id').optional().isNumeric(),
    body('crop').optional().isString(),
    body('symptoms').isArray().withMessage('symptoms must be an array'),
    body('diagnosis').optional(),
    body('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
    validate,
  ],
  escalateCase
);

router.get('/cases', protect, authorize('extension_officer', 'admin'), getAssignedCases);
router.get('/my-cases', protect, authorize('farmer'), getMyCases);
router.get('/outbreaks', protect, authorize('extension_officer', 'admin'), getOutbreakStats);

router.patch(
  '/cases/:id/resolve',
  protect,
  authorize('extension_officer', 'admin'),
  [param('id').isNumeric(), body('resolution_notes').optional().isString(), validate],
  resolveCase
);

router.patch(
  '/cases/:id/expert-diagnosis',
  protect,
  authorize('extension_officer', 'admin'),
  [param('id').isNumeric(), validate],
  updateExpertDiagnosis
);

module.exports = router;
