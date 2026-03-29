const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function testConnection() {
    console.log('Attempting to connect to database using:');
    const dbUrl = process.env.DATABASE_URL;
    // Mask password for safety in output
    const maskedUrl = dbUrl.replace(/:([^:@]+)@/, ':****@');
    console.log(`URL: ${maskedUrl}`);

    try {
        const client = await pool.connect();
        console.log('✅ SUCCESS: Connected to the database!');

        const res = await client.query('SELECT current_database(), current_user');
        console.log(`Database: ${res.rows[0].current_database}`);
        console.log(`User: ${res.rows[0].current_user}`);

        // Check for users table
        const tableCheck = await client.query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'users')");
        if (tableCheck.rows[0].exists) {
            console.log('✅ SUCCESS: "users" table exists.');
        } else {
            console.log('❌ FAILURE: "users" table DOES NOT exist. Please run database/schema.sql.');
        }

        client.release();
    } catch (err) {
        console.error('❌ CONNECTION FAILED:');
        console.error(err.message);
        if (err.message.includes('password authentication failed')) {
            console.log('\nTIP: Your password in .env does not match your PostgreSQL password.');
        } else if (err.message.includes('does not exist')) {
            console.log('\nTIP: The database "smart_agri" might not exist. Create it using: CREATE DATABASE smart_agri;');
        }
    } finally {
        await pool.end();
    }
}

testConnection();
