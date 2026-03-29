const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgres://postgres:12345@localhost:5432/smart_agri' });

async function checkColumns() {
    try {
        const res = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'market_prices'");
        console.log("COLUMNS_START");
        console.log(JSON.stringify(res.rows.map(r => r.column_name)));
        console.log("COLUMNS_END");
    } catch (err) {
        console.error("Error checking columns:", err);
    } finally {
        await pool.end();
    }
}

checkColumns();
