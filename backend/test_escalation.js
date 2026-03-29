const db = require('./config/db');

async function testEscalation() {
    try {
        // Find a farmer
        const farmer = await db.query("SELECT id FROM users WHERE role = 'farmer' LIMIT 1");
        if (farmer.rows.length === 0) {
            console.error('No farmer found');
            return;
        }
        const farmerId = farmer.rows[0].id;

        // Find an officer
        const officer = await db.query("SELECT id FROM users WHERE role = 'extension_officer' LIMIT 1");
        if (officer.rows.length === 0) {
            console.error('No officer found');
            return;
        }
        const officerId = officer.rows[0].id;

        console.log(`Testing escalation for farmer ${farmerId} to officer ${officerId}`);

        // Try direct insert to see if constraints are okay
        const insertRes = await db.query(
            `INSERT INTO disease_cases (farmer_id, symptoms, diagnosis, severity, assigned_officer_id)
             VALUES ($1, $2::jsonb, $3::jsonb, $4, $5)
             RETURNING id`,
            [farmerId, JSON.stringify(['Test Symptom']), JSON.stringify({ disease: 'Test Disease' }), 'medium', officerId]
        );
        console.log('Direct Insert Success, ID:', insertRes.rows[0].id);

        // Delete the test case
        await db.query("DELETE FROM disease_cases WHERE id = $1", [insertRes.rows[0].id]);
        console.log('Cleanup Success');

    } catch (err) {
        console.error('Integration Test Failure:', err);
    } finally {
        process.exit();
    }
}

testEscalation();
