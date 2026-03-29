const db = require('../config/db');
const NotificationService = require('../services/notificationService');

// @desc    Farmer submits sale request
// @route   POST /api/market/sell
// @access  Private (Farmer)
const submitSaleRequest = async (req, res, next) => {
    let { commodity, quantity, unit = 'kg', location, lat, lng, phone } = req.body;
    const farmerId = req.user.id;

    if (!commodity || !quantity) {
        res.status(400);
        return next(new Error('Commodity and quantity are required'));
    }

    // Normalize commodity name (trim whitespace)
    commodity = commodity.trim();

    const locationLat = location?.lat ?? lat;
    const locationLng = location?.lng ?? lng;
    const parsedLat = Number(locationLat);
    const parsedLng = Number(locationLng);
    const hasCoords = Number.isFinite(parsedLat) && Number.isFinite(parsedLng);

    if (!hasCoords) {
        res.status(400);
        return next(new Error('Please select a location on the map.'));
    }

    // Keep legacy text column populated for compatibility
    const finalAddress = `Pinned location (${parsedLat.toFixed(5)}, ${parsedLng.toFixed(5)})`;

    try {
        // Get current buying price for this commodity (case-insensitive match)
        const priceResult = await db.query(
            `SELECT price_per_kg, unit 
             FROM market_prices 
             WHERE LOWER(TRIM(commodity_name)) = LOWER(TRIM($1))
             ORDER BY quoted_at DESC LIMIT 1`,
            [commodity]
        );

        if (priceResult.rows.length === 0) {
            res.status(404);
            return next(new Error(`No buying price set for ${commodity}. Please contact admin.`));
        }

        const pricePerKg = parseFloat(priceResult.rows[0].price_per_kg);
        if (isNaN(pricePerKg) || pricePerKg <= 0) {
            res.status(400);
            return next(new Error(`Invalid price set for ${commodity}. Please contact admin.`));
        }

        // Calculate total based on quantity and price per kg
        const quantityNum = parseFloat(quantity);
        if (isNaN(quantityNum) || quantityNum <= 0) {
            res.status(400);
            return next(new Error('Invalid quantity'));
        }

        const expectedPricePerUnit = pricePerKg;
        const totalExpectedAmount = quantityNum * expectedPricePerUnit;

        // Use phone from request body if provided, otherwise get from user record
        let farmerPhone = phone;
        if (!farmerPhone) {
            const userResult = await db.query('SELECT phone FROM users WHERE id = $1', [farmerId]);
            farmerPhone = userResult.rows[0]?.phone || '';
        }

        // Create sale request
        const coordsColumnCheck = await db.query(
            `SELECT column_name FROM information_schema.columns
             WHERE table_name = 'sale_requests' AND column_name IN ('lat', 'lng')`
        );
        const hasLatColumn = coordsColumnCheck.rows.some((r) => r.column_name === 'lat');
        const hasLngColumn = coordsColumnCheck.rows.some((r) => r.column_name === 'lng');

        let result;
        if (hasLatColumn && hasLngColumn) {
            result = await db.query(
                `INSERT INTO sale_requests 
                 (farmer_id, commodity, quantity, unit, expected_price_per_unit, total_expected_amount, collection_address, farmer_phone, lat, lng)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                 RETURNING *`,
                [farmerId, commodity, quantity, unit, expectedPricePerUnit, totalExpectedAmount, finalAddress, farmerPhone, hasCoords ? parsedLat : null, hasCoords ? parsedLng : null]
            );
        } else {
            result = await db.query(
                `INSERT INTO sale_requests 
                 (farmer_id, commodity, quantity, unit, expected_price_per_unit, total_expected_amount, collection_address, farmer_phone)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                 RETURNING *`,
                [farmerId, commodity, quantity, unit, expectedPricePerUnit, totalExpectedAmount, finalAddress, farmerPhone]
            );
        }

        const saleRequest = result.rows[0];

        // Notify all admins
        const adminResult = await db.query("SELECT id, name FROM users WHERE role = 'admin'");

        const notificationContent = `[NEW SALE REQUEST] ${req.user.name} wants to sell ${quantity} ${unit} of ${commodity}. 
Price: Rs. ${expectedPricePerUnit}/${unit} (Total: Rs. ${totalExpectedAmount}). 
Contact: ${farmerPhone}
Address: ${finalAddress}`;

        for (const admin of adminResult.rows) {
            await NotificationService.notify({
                userId: admin.id,
                type: 'market',
                content: notificationContent,
                isCritical: true // Send SMS to admin
            });
        }

        res.status(201).json({
            success: true,
            message: 'Sale request submitted successfully. Admin will be notified.',
            data: saleRequest
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get farmer's sale requests
// @route   GET /api/market/my-sales
// @access  Private (Farmer)
const getMySaleRequests = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT * FROM sale_requests 
             WHERE farmer_id = $1 
             ORDER BY created_at DESC`,
            [req.user.id]
        );
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

// @desc    Get all sale requests (Admin)
// @route   GET /api/market/sale-requests
// @access  Private (Admin)
const getAllSaleRequests = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT sr.*, u.name as farmer_name, u.phone as user_phone
             FROM sale_requests sr
             JOIN users u ON sr.farmer_id = u.id
             ORDER BY sr.created_at DESC`
        );
        
        // Fix any sale requests with missing or invalid prices by recalculating from current market prices
        const fixedRequests = await Promise.all(result.rows.map(async (request) => {
            // If price is missing or NaN, try to get current price and recalculate
            if (!request.expected_price_per_unit || isNaN(request.expected_price_per_unit)) {
                try {
                    const priceResult = await db.query(
                        `SELECT price_per_kg 
                         FROM market_prices 
                         WHERE LOWER(TRIM(commodity_name)) = LOWER(TRIM($1))
                         ORDER BY quoted_at DESC LIMIT 1`,
                        [request.commodity]
                    );
                    
                    if (priceResult.rows.length > 0) {
                        const pricePerKg = parseFloat(priceResult.rows[0].price_per_kg);
                        if (!isNaN(pricePerKg) && pricePerKg > 0) {
                            const quantity = parseFloat(request.quantity) || 0;
                            const totalAmount = quantity * pricePerKg;
                            
                            // Update the database with correct values
                            await db.query(
                                `UPDATE sale_requests 
                                 SET expected_price_per_unit = $1, total_expected_amount = $2
                                 WHERE id = $3`,
                                [pricePerKg, totalAmount, request.id]
                            );
                            
                            // Return updated values
                            return {
                                ...request,
                                expected_price_per_unit: pricePerKg,
                                total_expected_amount: totalAmount
                            };
                        }
                    }
                } catch (err) {
                    console.error(`Error fixing price for sale request ${request.id}:`, err);
                }
            }
            return request;
        }));
        
        res.json(fixedRequests);
    } catch (error) {
        next(error);
    }
};

// @desc    Update sale request status (Admin)
// @route   PUT /api/market/sale-requests/:id/status
// @access  Private (Admin)
const updateSaleRequestStatus = async (req, res, next) => {
    const { status, admin_notes } = req.body;
    const { id } = req.params;

    if (!['pending', 'approved', 'collected', 'cancelled'].includes(status)) {
        res.status(400);
        return next(new Error('Invalid status'));
    }

    try {
        // Get sale request with farmer info
        const saleRequestResult = await db.query(
            `SELECT sr.*, u.name as farmer_name, u.id as farmer_id
             FROM sale_requests sr
             JOIN users u ON sr.farmer_id = u.id
             WHERE sr.id = $1`,
            [id]
        );

        if (saleRequestResult.rows.length === 0) {
            res.status(404);
            return next(new Error('Sale request not found'));
        }

        const saleRequest = saleRequestResult.rows[0];

        // Update status
        const updateResult = await db.query(
            `UPDATE sale_requests 
             SET status = $1, admin_notes = $2, updated_at = CURRENT_TIMESTAMP
             WHERE id = $3
             RETURNING *`,
            [status, admin_notes || null, id]
        );

        // Notify farmer about status change
        let notificationContent = '';
        if (status === 'approved') {
            notificationContent = `Your sale request for ${saleRequest.quantity} ${saleRequest.unit} of ${saleRequest.commodity} has been approved. Our team will contact you soon for collection.`;
        } else if (status === 'collected') {
            notificationContent = `Your ${saleRequest.commodity} has been collected. Payment of Rs. ${saleRequest.total_expected_amount} will be processed.`;
        } else if (status === 'cancelled') {
            notificationContent = `Your sale request for ${saleRequest.commodity} has been cancelled. ${admin_notes || ''}`;
        }

        if (notificationContent) {
            await NotificationService.notify({
                userId: saleRequest.farmer_id,
                type: 'market',
                content: notificationContent,
                isCritical: status === 'approved' || status === 'collected',
                force: true,
                sourceRef: `sale_status:${id}:${status}`,
            });
        }

        res.json({
            success: true,
            message: 'Sale request status updated',
            data: updateResult.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    submitSaleRequest,
    getMySaleRequests,
    getAllSaleRequests,
    updateSaleRequestStatus
};

