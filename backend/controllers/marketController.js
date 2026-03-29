const db = require('../config/db');
const { getTodayStoredPrices } = require('../services/marketService');

// @desc    Get all latest buying prices (what admin will pay farmers)
// @route   GET /api/market/prices
// @access  Public
const getMarketPrices = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT DISTINCT ON (commodity_name) 
              commodity_name,
              market_name, 
              price_per_kg, 
              unit,
              quoted_at,
              image_url,
              description,
              trend
             FROM market_prices 
             ORDER BY commodity_name, quoted_at DESC`
        );
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

// @desc    Get today's stored prices
// @route   GET /api/market/today
// @access  Public
const getTodayPrices = async (req, res, next) => {
    try {
        const prices = await getTodayStoredPrices();
        res.json({
            success: true,
            count: prices.length,
            data: prices
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Compare prices for a specific commodity across different dates/markets
// @route   GET /api/market/compare/:commodity
// @access  Public
const comparePrices = async (req, res, next) => {
    const { commodity } = req.params;

    try {
        const result = await db.query(
            `SELECT commodity_name, market_name, price_per_kg, quoted_at 
             FROM market_prices 
             WHERE commodity_name ILIKE $1 
             ORDER BY quoted_at DESC`,
            [commodity]
        );

        if (result.rows.length === 0) {
            res.status(404);
            throw new Error(`No price data found for ${commodity}`);
        }

        res.json({
            commodity,
            comparisons: result.rows
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Admin sets buying price (what admin will pay farmers)
// @route   POST /api/market/prices
// @access  Private (Admin)
const updatePrice = async (req, res, next) => {
    const { commodity, market_name, price, image_url, description } = req.body;
    const date = new Date().toISOString().split('T')[0];
    const unit = 'kg'; // Default to kg since farmers will specify quantity

    try {
        const result = await db.query(
            `INSERT INTO market_prices (commodity_name, market_name, price_per_kg, unit, quoted_at, image_url, description) 
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT (commodity_name, quoted_at) 
             DO UPDATE SET 
                 price_per_kg = EXCLUDED.price_per_kg, 
                 market_name = EXCLUDED.market_name,
                 image_url = EXCLUDED.image_url,
                 description = EXCLUDED.description,
                 unit = EXCLUDED.unit
             RETURNING *`,
            [commodity, market_name, price, unit, date, image_url, description]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        next(error);
    }
};

// @desc    Get all market prices for admin management
// @route   GET /api/market/admin/prices
// @access  Private (Admin)
const getAllPricesForAdmin = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT mp.*
             FROM market_prices mp
             ORDER BY mp.quoted_at DESC, mp.commodity_name ASC`
        );
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete market price
// @route   DELETE /api/market/prices/:id
// @access  Private (Admin)
const deletePrice = async (req, res, next) => {
    try {
        const result = await db.query(
            'DELETE FROM market_prices WHERE id = $1 RETURNING *',
            [req.params.id]
        );

        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('Price not found');
        }

        res.json({ success: true, message: 'Price deleted successfully' });
    } catch (error) {
        next(error);
    }
};

// @desc    Manually trigger price fetch (Admin only - for testing)
// @route   POST /api/market/fetch
// @access  Private (Admin)
const triggerPriceFetch = async (req, res, next) => {
    try {
        const { fetchAndStorePrices } = require('../services/marketService');
        const result = await fetchAndStorePrices();

        if (result.success) {
            res.json({
                success: true,
                message: 'Prices fetched and stored successfully',
                inserted: result.inserted,
                updated: result.updated,
                timestamp: result.timestamp
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to fetch prices',
                error: result.error,
                timestamp: result.timestamp
            });
        }
    } catch (error) {
        next(error);
    }
};

module.exports = { getMarketPrices, getTodayPrices, comparePrices, updatePrice, triggerPriceFetch, getAllPricesForAdmin, deletePrice };
