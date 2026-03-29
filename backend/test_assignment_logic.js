const db = require('./config/db');

// Mock req.user and req.body as expected by escalateCase
const chooseOfficerForFarmer = async (farmerId) => {
    const farmerProfile = await db.query(
        `SELECT location_details
         FROM farmer_profiles
         WHERE user_id = $1`,
        [farmerId]
    );
    const district = farmerProfile.rows[0]?.location_details?.district;

    if (district) {
        const byDistrict = await db.query(
            `SELECT u.id
             FROM extension_officers eo
             JOIN users u ON u.id = eo.user_id
             WHERE u.role = 'extension_officer'
               AND eo.district ILIKE $1
             ORDER BY eo.created_at ASC
             LIMIT 1`,
            [district]
        );
        if (byDistrict.rows.length > 0) return byDistrict.rows[0].id;
    }

    const anyOfficer = await db.query(
        `SELECT id
         FROM users
         WHERE role = 'extension_officer'
         ORDER BY created_at ASC
         LIMIT 1`
    );
    return anyOfficer.rows[0]?.id || null;
};

async function testLogic() {
    try {
        const farmer = await db.query("SELECT id FROM users WHERE role = 'farmer' LIMIT 1");
        const farmerId = farmer.rows[0].id;

        console.log('Testing chooseOfficerForFarmer for farmer ID:', farmerId);
        const officerId = await chooseOfficerForFarmer(farmerId);
        console.log('Assigned Officer ID:', officerId);

        if (officerId) {
            console.log('SUCCESS: Logic working with NEW tables!');
        } else {
            console.log('FAILED: No officer found even after seeding.');
        }
    } catch (err) {
        console.error('CRITICAL FAILURE:', err);
    } finally {
        process.exit();
    }
}

testLogic();
