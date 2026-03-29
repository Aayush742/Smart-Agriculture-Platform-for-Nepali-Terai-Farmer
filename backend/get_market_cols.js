const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgres://postgres:12345@localhost:5432/smart_agri' });

async function getColumns() {
    try {
        const res = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'market_prices' 
            ORDER BY ordinal_position
        `);
        console.log('MARKET_PRICES_COLUMNS:');
        res.rows.forEach(r => console.log(r.column_name));
    } catch (err) {
        console.error(err);
    } finally {
        await pool.end();
    }
}

getColumns();
