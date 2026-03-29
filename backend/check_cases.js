const db = require('./config/db');

async function checkCases() {
    try {
        const res = await db.query(`
            SELECT dc.id, dc.farmer_id, dc.assigned_officer_id, dc.status, dc.created_at,
                   u.name as farmer_name, o.name as officer_name
            FROM disease_cases dc
            JOIN users u ON u.id = dc.farmer_id
            LEFT JOIN users o ON o.id = dc.assigned_officer_id
            ORDER BY dc.created_at DESC
            LIMIT 5
        `);
        console.log('Recent Disease Cases:', JSON.stringify(res.rows, null, 2));

        const officers = await db.query(`SELECT id, name, role FROM users WHERE role = 'extension_officer'`);
        console.log('Available Officers:', JSON.stringify(officers.rows, null, 2));

    } catch (err) {
        console.error('Error checking cases:', err);
    } finally {
        process.exit();
    }
}

checkCases();
