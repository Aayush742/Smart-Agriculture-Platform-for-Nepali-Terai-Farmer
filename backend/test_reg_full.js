const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

const pool = new Pool({ connectionString: 'postgres://postgres:12345@localhost:5432/smart_agri' });

const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

async function testFullRegistration() {
    const name = "Simulated User";
    const phone = "9811111111";
    const password = "password123";
    const role = "farmer";

    try {
        console.log("Checking if user exists...");
        const userExists = await pool.query('SELECT * FROM users WHERE phone = $1', [phone]);
        if (userExists.rows.length > 0) {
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

        const user = newUser.rows[0];
        console.log("User created:", user);

        console.log("Inserting farmer profile...");
        const address = "Nepal Terai";
        await pool.query(
            `INSERT INTO farmer_profiles (user_id, location_details) 
             VALUES ($1, $2)
             ON CONFLICT (user_id) 
             DO UPDATE SET location_details = EXCLUDED.location_details`,
            [user.id, JSON.stringify({ address: address.trim() })]
        );
        console.log("Farmer profile inserted!");

        console.log("Generating token...");
        console.log("JWT_SECRET is:", process.env.JWT_SECRET ? "Defined" : "UNDEFINED");
        const token = generateToken(user.id, user.role);
        console.log("Token generated:", token.substring(0, 10) + "...");

        console.log("Full Success!");
    } catch (err) {
        console.error("Error during full registration:", err);
    } finally {
        await pool.end();
    }
}

testFullRegistration();
