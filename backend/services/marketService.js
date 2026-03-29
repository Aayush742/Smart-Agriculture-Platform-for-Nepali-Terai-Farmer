const axios = require('axios');
const db = require('../config/db');

// Agricultural commodities to fetch
const AGRICULTURAL_COMMODITIES = ['wheat', 'rice', 'corn', 'soybeans', 'sugar'];

/**
 * Fetch latest prices from CommodityPriceAPI
 * @returns {Promise<Array>} Array of price objects
 */
const fetchCommodityPrices = async () => {
    const apiKey = process.env.COMMODITY_API_KEY;

    if (!apiKey || apiKey === 'your_api_key_here') {
        throw new Error('COMMODITY_API_KEY is not set in environment variables');
    }

    try {
        console.log('[Market Service] Fetching prices from CommodityPriceAPI...');

        const response = await axios.get('https://api.commoditypriceapi.com/v2/latest', {
            params: {
                apiKey: apiKey
            },
            timeout: 10000 // 10 second timeout
        });

        // Handle different possible response formats
        let pricesData = [];

        if (response.data?.data && Array.isArray(response.data.data)) {
            pricesData = response.data.data;
        } else if (Array.isArray(response.data)) {
            pricesData = response.data;
        } else if (response.data?.prices && Array.isArray(response.data.prices)) {
            pricesData = response.data.prices;
        } else {
            throw new Error('Invalid response format from CommodityPriceAPI');
        }

        // Filter only agricultural commodities
        // Handle different field names: commodity, name, symbol, etc.
        const agriculturalPrices = pricesData.filter(item => {
            const commodityName = (item.commodity || item.name || item.symbol || '').toLowerCase();
            return AGRICULTURAL_COMMODITIES.includes(commodityName);
        });

        console.log(`[Market Service] Fetched ${agriculturalPrices.length} agricultural commodity prices`);
        return agriculturalPrices;

    } catch (error) {
        console.error('[Market Service] Error fetching prices:', error.message);
        if (error.response) {
            console.error('[Market Service] API Response Status:', error.response.status);
            console.error('[Market Service] API Response Data:', error.response.data);
        }
        throw error;
    }
};

/**
 * Store prices in database with duplicate prevention
 * @param {Array} prices - Array of price objects from API
 * @returns {Promise<Object>} Result with inserted/updated counts
 */
const storePrices = async (prices) => {
    if (!prices || prices.length === 0) {
        console.log('[Market Service] No prices to store');
        return { inserted: 0, updated: 0 };
    }

    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    let inserted = 0;
    let updated = 0;

    try {
        for (const priceItem of prices) {
            // Handle different field names in API response
            const commodity = (priceItem.commodity || priceItem.name || priceItem.symbol || '').toLowerCase();
            const price = parseFloat(priceItem.value || priceItem.price || priceItem.last || 0);
            const unit = priceItem.unit || priceItem.currency || 'USD';
            const marketName = priceItem.market || priceItem.market_name || 'Global Market';

            if (!commodity || price <= 0) {
                console.warn(`[Market Service] Skipping invalid price data:`, priceItem);
                continue;
            }

            try {
                // Use ON CONFLICT to update if exists, insert if not
                const result = await db.query(
                    `INSERT INTO market_prices (commodity_name, market_name, price_per_kg, quoted_at)
                     VALUES ($1, $2, $3, $4)
                     ON CONFLICT (commodity_name, quoted_at)
                     DO UPDATE SET 
                         price_per_kg = EXCLUDED.price_per_kg,
                         market_name = EXCLUDED.market_name
                     RETURNING *`,
                    [commodity, marketName, price, today]
                );

                // Check if it was an update or insert by checking if record existed
                const existingCheck = await db.query(
                    'SELECT id FROM market_prices WHERE commodity_name = $1 AND quoted_at = $2',
                    [commodity, today]
                );

                if (existingCheck.rows.length > 0 && existingCheck.rows[0].id === result.rows[0].id) {
                    // This was an update (we can't easily detect, so we'll count as updated if conflict occurred)
                    updated++;
                } else {
                    inserted++;
                }

                console.log(`[Market Service] Stored price for ${commodity}: ${price} ${unit}`);

            } catch (dbError) {
                console.error(`[Market Service] Database error for ${commodity}:`, dbError.message);
                // Continue with next commodity
            }
        }

        console.log(`[Market Service] Price storage complete. Inserted: ${inserted}, Updated: ${updated}`);
        return { inserted, updated };

    } catch (error) {
        console.error('[Market Service] Error storing prices:', error.message);
        throw error;
    }
};

/**
 * Get today's stored prices from database
 * @returns {Promise<Array>} Array of today's prices
 */
const getTodayStoredPrices = async () => {
    const today = new Date().toISOString().split('T')[0];

    try {
        const query = `SELECT id, commodity_name, market_name, price_per_kg, quoted_at
             FROM market_prices
             WHERE quoted_at = $1
             ORDER BY commodity_name ASC`;
        console.log('[Market Service] Executing query:', query);
        const result = await db.query(query, [today]);

        return result.rows;
    } catch (error) {
        console.error('[Market Service] Error fetching today\'s prices:', error.message);
        throw error;
    }
};

/**
 * Fetch and store prices (used by cron job)
 * @returns {Promise<Object>} Result with success status and counts
 */
const fetchAndStorePrices = async () => {
    try {
        console.log('[Market Service] Starting daily price fetch and store...');

        // Fetch prices from API
        const prices = await fetchCommodityPrices();

        // Store in database
        const result = await storePrices(prices);

        console.log('[Market Service] Daily price fetch completed successfully');
        return {
            success: true,
            ...result,
            timestamp: new Date().toISOString()
        };

    } catch (error) {
        console.error('[Market Service] Daily price fetch failed:', error.message);
        return {
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
};

module.exports = {
    fetchCommodityPrices,
    storePrices,
    getTodayStoredPrices,
    fetchAndStorePrices,
    AGRICULTURAL_COMMODITIES
};
