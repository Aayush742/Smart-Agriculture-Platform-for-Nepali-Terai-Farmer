const db = require('./config/db');

const describeTable = async () => {
    try {
        const result = await db.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'disease_advisory'
        `);
        console.log('Columns in disease_advisory:', result.rows);
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
};

describeTable();
