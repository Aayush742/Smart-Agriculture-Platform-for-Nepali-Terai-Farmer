const express = require('express');
const router = express.Router();
const { getMarketPrices, getTodayPrices, comparePrices, updatePrice, triggerPriceFetch, getAllPricesForAdmin, deletePrice } = require('../controllers/marketController');
const { submitSaleRequest, getMySaleRequests, getAllSaleRequests, updateSaleRequestStatus } = require('../controllers/saleRequestController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/prices', getMarketPrices);
router.get('/today', getTodayPrices);
router.get('/compare/:commodity', comparePrices);

// Farmer routes
router.post('/sell', protect, authorize('farmer'), submitSaleRequest);
router.get('/my-sales', protect, authorize('farmer'), getMySaleRequests);

// Admin routes
router.get('/admin/prices', protect, authorize('admin'), getAllPricesForAdmin);
router.post('/prices', protect, authorize('admin'), updatePrice);
router.delete('/prices/:id', protect, authorize('admin'), deletePrice);
router.post('/fetch', protect, authorize('admin'), triggerPriceFetch);
router.get('/sale-requests', protect, authorize('admin'), getAllSaleRequests);
router.put('/sale-requests/:id/status', protect, authorize('admin'), updateSaleRequestStatus);

module.exports = router;
