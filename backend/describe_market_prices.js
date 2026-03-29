const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgres://postgres:12345@localhost:5432/smart_agri' });

async function describeTable() {
    try {
        const res = await pool.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns 
            WHERE table_name = 'market_prices'
            ORDER BY ordinal_position
        `);
        console.log("MARKET_PRICES_SCHEMA:");
        console.table(res.rows);
    } catch (err) {
        console.error("Error describing table:", err);
    } finally {
        await pool.end();
    }
}

describeTable();
