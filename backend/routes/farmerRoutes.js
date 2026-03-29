const express = require('express');
const router = express.Router();
const { addFarm, getMyFarms } = require('../controllers/farmController');
const { addCrop, updateCrop, getCrops } = require('../controllers/cropController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Farm routes
router.post('/farms', protect, authorize('farmer'), addFarm);
router.get('/farms', protect, authorize('farmer'), getMyFarms);

// Crop catalog routes (Expert/Admin can add/update, everyone can view)
router.post('/crops', protect, authorize('admin', 'extension_officer'), addCrop);
router.put('/crops/:id', protect, authorize('admin', 'extension_officer'), updateCrop);
router.get('/crops', getCrops);

module.exports = router;
