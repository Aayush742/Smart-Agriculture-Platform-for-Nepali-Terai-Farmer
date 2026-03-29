const db = require('./config/db');

async function checkExpertData() {
    try {
        const cases = await db.query("SELECT * FROM disease_cases");
        console.log('Total Disease Cases:', cases.rows.length);
        console.log('Cases:', JSON.stringify(cases.rows, null, 2));

        const officers = await db.query("SELECT * FROM extension_officers");
        console.log('Extension Officers (eo table):', JSON.stringify(officers.rows, null, 2));

        const users = await db.query("SELECT id, name, role FROM users WHERE role = 'extension_officer'");
        console.log('Users with officer role:', JSON.stringify(users.rows, null, 2));

    } catch (err) {
        console.error('Error:', err);
    } finally {
        process.exit();
    }
}

checkExpertData();
