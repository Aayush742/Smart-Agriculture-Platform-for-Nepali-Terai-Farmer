const db = require('./config/db');
const fs = require('fs');
const path = require('path');

const runMigration = async () => {
    const migrationPath = path.join(__dirname, '../database/expert_features_migration.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');

    try {
        console.log('Running migration: expert_features_migration.sql...');
        await db.query(sql);
        console.log('Migration completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error.message);
        process.exit(1);
    }
};

runMigration();
