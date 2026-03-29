const db = require('../config/db');
const NotificationService = require('../services/notificationService');

let orderDeliveryColsReady = false;

async function ensureOrderDeliveryColumns() {
    if (orderDeliveryColsReady) return;
    await db.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_lat DOUBLE PRECISION');
    await db.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_lng DOUBLE PRECISION');
    orderDeliveryColsReady = true;
}

function parseOrderDeliveryLocation(body) {
    const loc = body.location;
    const latRaw = loc != null && typeof loc === 'object' ? loc.lat : body.lat;
    const lngRaw = loc != null && typeof loc === 'object' ? loc.lng : body.lng;
    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return null;
    }
    return { lat, lng };
}

// @desc    Create new order
// @route   POST /api/orders
// @access  Private/Farmer
const addOrderItems = async (req, res, next) => {
    const { orderItems, totalAmount } = req.body;

    if (!orderItems || orderItems.length === 0) {
        res.status(400);
        return next(new Error('No order items'));
    }

    try {
        await ensureOrderDeliveryColumns();
    } catch (e) {
        console.error('orders delivery columns:', e.message);
        res.status(500);
        return next(new Error('Could not prepare order storage'));
    }

    const delivery = parseOrderDeliveryLocation(req.body);
    if (!delivery) {
        res.status(400);
        return next(new Error('Please select a delivery location on the map.'));
    }

    const client = await db.pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Create Order
        const orderResult = await client.query(
            `INSERT INTO orders (farmer_id, total_amount, status, delivery_lat, delivery_lng)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [req.user.id, totalAmount, 'pending', delivery.lat, delivery.lng]
        );
        const orderId = orderResult.rows[0].id;

        // 2. Create Order Items and Update Stock
        for (const item of orderItems) {
            // Check stock
            const productResult = await client.query('SELECT stock FROM products WHERE id = $1', [item.product_id]);
            const product = productResult.rows[0];

            if (!product || product.stock < item.quantity) {
                throw new Error(`Insufficient stock for product ID ${item.product_id}`);
            }

            // Insert Order Item
            await client.query(
                'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)',
                [orderId, item.product_id, item.quantity, item.price]
            );

            // Update Stock
            await client.query(
                'UPDATE products SET stock = stock - $1 WHERE id = $2',
                [item.quantity, item.product_id]
            );
        }

        await client.query('COMMIT');

        const placed = orderResult.rows[0];
        await NotificationService.notify({
            userId: req.user.id,
            type: 'order',
            content: `Your shop order #${placed.id} for Rs. ${placed.total_amount} was placed successfully. We will process it soon.`,
            force: true,
            sourceRef: `order_placed:${placed.id}`,
        });

        res.status(201).json(placed);
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/my
// @access  Private/Farmer
const getMyOrders = async (req, res, next) => {
    try {
        const result = await db.query(
            'SELECT * FROM orders WHERE farmer_id = $1 ORDER BY created_at DESC',
            [req.user.id]
        );
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private/Admin
const getOrders = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT o.*, u.name as farmer_name 
             FROM orders o 
             JOIN users u ON o.farmer_id = u.id 
             ORDER BY o.created_at DESC`
        );
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
    try {
        const orderResult = await db.query(
            `SELECT o.*, u.name as farmer_name, u.phone as farmer_phone 
             FROM orders o 
             JOIN users u ON o.farmer_id = u.id 
             WHERE o.id = $1`,
            [req.params.id]
        );

        if (orderResult.rows.length === 0) {
            res.status(404);
            throw new Error('Order not found');
        }

        const itemsResult = await db.query(
            `SELECT oi.*, p.name as product_name, p.image_url 
             FROM order_items oi 
             JOIN products p ON oi.product_id = p.id 
             WHERE oi.order_id = $1`,
            [req.params.id]
        );

        const order = orderResult.rows[0];
        order.orderItems = itemsResult.rows;

        res.json(order);
    } catch (error) {
        next(error);
    }
};

const ORDER_STATUSES = ['pending', 'shipped', 'delivered', 'cancelled'];

function orderStatusMessage(status, orderId, totalAmount) {
    const id = orderId;
    const amt = totalAmount != null ? ` Total: Rs. ${totalAmount}.` : '';
    switch (status) {
        case 'pending':
            return `Your shop order #${id} is pending confirmation.${amt}`;
        case 'shipped':
            return `Your shop order #${id} has been shipped.${amt}`;
        case 'delivered':
            return `Your shop order #${id} has been delivered. Thank you!${amt}`;
        case 'cancelled':
            return `Your shop order #${id} has been cancelled.${amt}`;
        default:
            return `Your shop order #${id} status was updated.${amt}`;
    }
}

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res, next) => {
    const { status } = req.body;
    if (!status || !ORDER_STATUSES.includes(String(status).toLowerCase())) {
        res.status(400);
        return next(new Error('Invalid order status'));
    }
    const nextStatus = String(status).toLowerCase();

    try {
        const existing = await db.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
        if (existing.rows.length === 0) {
            res.status(404);
            throw new Error('Order not found');
        }
        const before = existing.rows[0];

        if (before.status === nextStatus) {
            return res.json(before);
        }

        const result = await db.query(
            'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [nextStatus, req.params.id]
        );
        const updated = result.rows[0];

        const content = orderStatusMessage(nextStatus, updated.id, updated.total_amount);
        await NotificationService.notify({
            userId: updated.farmer_id,
            type: 'order',
            content,
            force: true,
            sourceRef: `order_status:${updated.id}:${nextStatus}`,
        });

        res.json(updated);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    addOrderItems,
    getMyOrders,
    getOrders,
    getOrderById,
    updateOrderStatus,
};
