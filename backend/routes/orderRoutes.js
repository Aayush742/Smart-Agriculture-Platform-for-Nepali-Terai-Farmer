const express = require('express');
const router = express.Router();
const {
    addOrderItems,
    getMyOrders,
    getOrders,
    getOrderById,
    updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
    .post(protect, authorize('farmer'), addOrderItems)
    .get(protect, authorize('admin'), getOrders);

router.route('/my')
    .get(protect, authorize('farmer'), getMyOrders);

router.route('/:id')
    .get(protect, getOrderById);

router.route('/:id/status')
    .put(protect, authorize('admin'), updateOrderStatus);

module.exports = router;
