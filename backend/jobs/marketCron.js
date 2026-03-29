const cron = require('node-cron');
const { fetchAndStorePrices } = require('../services/marketService');
const db = require('../config/db');
const { ensurePlatformAdminTables } = require('../services/platformAdminTables');

/**
 * Initialize the market price cron job
 * Runs daily at 6:00 AM
 */
const initMarketCron = () => {
    // Cron expression: '0 6 * * *' = Every day at 6:00 AM
    // Format: minute hour day month day-of-week
    const cronSchedule = '0 6 * * *';

    console.log('[Market Cron] Initializing daily price fetch cron job...');
    console.log('[Market Cron] Schedule: Every day at 6:00 AM');

    const job = cron.schedule(cronSchedule, async () => {
        console.log('[Market Cron] Cron job triggered at:', new Date().toISOString());
        
        try {
            const result = await fetchAndStorePrices();

            try {
                await ensurePlatformAdminTables();
                const ts = new Date().toISOString();
                const statusText = result.success ? 'ok' : String(result.error || 'failed').slice(0, 500);
                await db.query(
                    `UPDATE system_settings SET value = $1, updated_at = NOW() WHERE key = 'market_cron_last_run'`,
                    [ts]
                );
                await db.query(
                    `UPDATE system_settings SET value = $1, updated_at = NOW() WHERE key = 'market_cron_last_status'`,
                    [statusText]
                );
            } catch (metaErr) {
                console.error('[Market Cron] Could not persist cron metadata:', metaErr.message);
            }

            if (result.success) {
                console.log('[Market Cron] ✅ Successfully fetched and stored prices');
                console.log(`[Market Cron] Inserted: ${result.inserted}, Updated: ${result.updated}`);
            } else {
                console.error('[Market Cron] ❌ Failed to fetch/store prices:', result.error);
            }
        } catch (error) {
            console.error('[Market Cron] ❌ Unexpected error in cron job:', error.message);
        }
    }, {
        scheduled: true,
        timezone: "Asia/Kathmandu" // Nepal timezone
    });

    // Optional: Run immediately on startup for testing (comment out in production)
    // Uncomment the line below if you want to test the fetch immediately
    // fetchAndStorePrices().then(result => {
    //     console.log('[Market Cron] Initial fetch result:', result);
    // });

    console.log('[Market Cron] ✅ Cron job initialized and scheduled');
    
    return job;
};

module.exports = { initMarketCron };
