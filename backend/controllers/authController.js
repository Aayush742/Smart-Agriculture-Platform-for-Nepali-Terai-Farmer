const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { generateToken } = require('../utils/generateToken');
const { writeAuditLog } = require('../utils/auditLog');
const { mapDistrictToCoordinates } = require('../utils/districtCoordinates');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
    const { name, phone, email, password, address, role } = req.body;

    const isAddressObject = address && typeof address === 'object';
    const addressString = !isAddressObject ? String(address || '').trim() : '';
    const district = isAddressObject ? String(address.district || '').trim() : '';
    const municipality = isAddressObject ? String(address.municipality || '').trim() : '';

    if (isAddressObject) {
        if (!district || !municipality) {
            res.status(400);
            return next(new Error('District and City/Municipality are required'));
        }
    } else {
        if (!addressString) {
            res.status(400);
            return next(new Error('Address is required'));
        }
    }

    const client = await db.pool.connect();
    try {
        await client.query('BEGIN');
        let savedLocationDetails = null;

        // Check if phone already exists
        const phoneExists = await client.query('SELECT * FROM users WHERE phone = $1', [phone]);
        if (phoneExists.rows.length > 0) {
            res.status(400);
            throw new Error('Phone number already registered');
        }

        // Check if email already exists
        const emailExists = await client.query('SELECT * FROM users WHERE email = $1', [email]);
        if (emailExists.rows.length > 0) {
            res.status(400);
            throw new Error('Email already registered');
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // First insert user
        const newUser = await client.query(
            'INSERT INTO users (name, phone, email, password_hash, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, phone, email, role',
            [name, phone, email, hashedPassword, role || 'farmer']
        );

        const user = newUser.rows[0];

        // Store address in farmer_profiles if farmer, or create a profile entry
        if (role === 'farmer' || !role) {
            let locationDetails;
            if (isAddressObject) {
                locationDetails = {
                    village: String(address.village || '').trim(),
                    municipality,
                    district,
                    province: String(address.province || '').trim()
                };
                const coords = mapDistrictToCoordinates(district);
                if (coords) {
                    locationDetails.lat = coords.lat;
                    locationDetails.lon = coords.lon;
                }
            } else {
                locationDetails = { address: addressString };
            }

            await client.query(
                `INSERT INTO farmer_profiles (user_id, location_details) 
                 VALUES ($1, $2)
                 ON CONFLICT (user_id) 
                 DO UPDATE SET location_details = EXCLUDED.location_details`,
                [user.id, JSON.stringify(locationDetails)]
            );

            savedLocationDetails = locationDetails;
        }

        await client.query('COMMIT');
        console.log("User and profile created success:", user.phone);

        const token = generateToken(user.id, user.role);
        res.status(201).json({
            id: user.id,
            name: user.name,
            phone: user.phone,
            email: user.email,
            role: user.role,
            token: token,
            profile: savedLocationDetails ? { location_details: savedLocationDetails } : null,
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error("Registration transaction error:", error);
        next(error);
    } finally {
        client.release();
    }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
    const { phoneOrEmail, password } = req.body;

    try {
        // Check if phoneOrEmail is an email (contains @ and .) or phone number
        // More robust email detection: must contain @ and at least one dot after @
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const isEmail = emailPattern.test(phoneOrEmail);

        let result;
        if (isEmail) {
            // Login with email
            result = await db.query('SELECT * FROM users WHERE email = $1', [phoneOrEmail.toLowerCase().trim()]);
        } else {
            // Login with phone number
            result = await db.query('SELECT * FROM users WHERE phone = $1', [phoneOrEmail.trim()]);
        }

        const user = result.rows[0];

        if (user && (await bcrypt.compare(password, user.password_hash))) {
            await writeAuditLog({
                userId: user.id,
                action: 'auth.login_success',
                details: { role: user.role },
                ip: req.ip,
            });
            res.json({
                id: user.id,
                name: user.name,
                phone: user.phone,
                email: user.email,
                role: user.role,
                token: generateToken(user.id, user.role),
            });
        } else {
            await writeAuditLog({
                userId: user?.id ?? null,
                action: 'auth.login_failure',
                details: { identifier: String(phoneOrEmail || '').slice(0, 80) },
                ip: req.ip,
            });
            res.status(401);
            throw new Error('Invalid phone number/email or password');
        }
    } catch (error) {
        next(error);
    }
};

module.exports = { registerUser, loginUser };
