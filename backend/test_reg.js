const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({ connectionString: 'postgres://postgres:12345@localhost:5432/smart_agri' });

async function testRegistration() {
    const name = "Test User";
    const phone = "9800000000";
    const password = "password123";
    const role = "farmer";

    try {
        console.log("Checking if user exists...");
        const userExists = await pool.query('SELECT * FROM users WHERE phone = $1', [phone]);
        if (userExists.rows.length > 0) {
            console.log("User already exists. Deleting for test...");
            await pool.query('DELETE FROM users WHERE phone = $1', [phone]);
        }

        console.log("Hashing password...");
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        console.log("Inserting user...");
        const newUser = await pool.query(
            'INSERT INTO users (name, phone, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, phone, role',
            [name, phone, hashedPassword, role]
        );

        console.log("Success:", newUser.rows[0]);
    } catch (err) {
        console.error("Error during registration:", err);
    } finally {
        await pool.end();
    }
}

testRegistration();
