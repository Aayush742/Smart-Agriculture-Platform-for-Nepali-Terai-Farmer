const db = require('./config/db');

async function finalTest() {
    try {
        console.log('--- FINAL ESCALATION TEST ---');

        // 1. Check if officer 27 exists
        const officer = await db.query('SELECT id, name FROM users WHERE id = 27');
        if (officer.rows.length === 0) {
            console.log('Officer 27 not found. This might be why the previous test failed.');
            // Fallback to any officer
            const anyOfficer = await db.query("SELECT id FROM users WHERE role = 'extension_officer' LIMIT 1");
            if (anyOfficer.rows.length === 0) throw new Error('No extension officer in DB');
            var officerId = anyOfficer.rows[0].id;
        } else {
            var officerId = 27;
        }

        // 2. Check if farmer 3 exists
        const farmer = await db.query('SELECT id FROM users WHERE role = \'farmer\' LIMIT 1');
        if (farmer.rows.length === 0) throw new Error('No farmer in DB');
        const farmerId = farmer.rows[0].id;

        console.log(`Using Farmer: ${farmerId}, Officer: ${officerId}`);

        // 3. Attempt Insert
        const res = await db.query(
            `INSERT INTO disease_cases (farmer_id, symptoms, diagnosis, severity, assigned_officer_id)
             VALUES ($1, $2::jsonb, $3::jsonb, $4, $5)
             RETURNING id`,
            [farmerId, JSON.stringify(['Final Test']), JSON.stringify({ disease: 'Healthy' }), 'low', officerId]
        );

        console.log('✅ SUCCESS: Disease case inserted with ID:', res.rows[0].id);

        // 4. Cleanup
        await db.query('DELETE FROM disease_cases WHERE id = $1', [res.rows[0].id]);
        console.log('🧹 Cleanup done.');

    } catch (err) {
        console.error('❌ FINAL TEST FAILED:', err.message);
        console.error(err.stack);
    } finally {
        process.exit();
    }
}

finalTest();
