const express = require('express');
const router = express.Router();
const {
    getAllFarmers,
    getFarmerDetail,
    sendManualAdvisory,
    getSystemReports,
    getDashboardStats,
    broadcastAdvisory,
    getRiskAlerts,
    getExpertNotifications
} = require('../controllers/expertController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);
router.use(authorize('extension_officer', 'admin'));

router.get('/farmers', getAllFarmers);
router.get('/farmer/:id', getFarmerDetail);
router.post('/advise', sendManualAdvisory);
router.get('/reports', getSystemReports);
router.get('/stats', getDashboardStats);
router.post('/broadcast', broadcastAdvisory);
router.get('/risk-alerts', getRiskAlerts);
router.get('/notifications', getExpertNotifications);

module.exports = router;
