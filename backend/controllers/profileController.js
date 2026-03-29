const db = require('../config/db');
const { mapDistrictToCoordinates } = require('../utils/districtCoordinates');

// @desc    Get user profile
// @route   GET /api/profile
// @access  Private
const getProfile = async (req, res, next) => {
    try {
        // Get user info
        const userResult = await db.query(
            'SELECT id, name, phone, email, role, created_at FROM users WHERE id = $1',
            [req.user.id]
        );

        if (userResult.rows.length === 0) {
            res.status(404);
            throw new Error('User not found');
        }

        const user = userResult.rows[0];

        // Get farmer profile if exists
        const profileResult = await db.query(
            'SELECT * FROM farmer_profiles WHERE user_id = $1',
            [req.user.id]
        );

        const profile = profileResult.rows[0] || null;

        res.json({
            ...user,
            profile: profile ? {
                citizenship_number: profile.citizenship_number,
                location_details: profile.location_details,
                experience_years: profile.experience_years,
                education_level: profile.education_level,
                language_preference: profile.language_preference
            } : null
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update user profile
// @route   PUT /api/profile
// @access  Private
const updateProfile = async (req, res, next) => {
    const { name, email, address, citizenship_number, experience_years, education_level, language_preference } = req.body;

    try {
        // Update user table
        const updateFields = [];
        const updateValues = [];
        let paramCount = 1;

        if (name) {
            updateFields.push(`name = $${paramCount++}`);
            updateValues.push(name);
        }

        if (email !== undefined) {
            updateFields.push(`email = $${paramCount++}`);
            updateValues.push(email);
        }

        if (updateFields.length > 0) {
            updateValues.push(req.user.id);
            const userUpdateQuery = `UPDATE users SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramCount} RETURNING id, name, phone, email, role`;
            await db.query(userUpdateQuery, updateValues);
        }

        // Update or create farmer profile
        let locationDetails = null;
        if (address) {
            locationDetails = {
                village: address.village || '',
                municipality: address.municipality || '',
                district: address.district || '',
                province: address.province || ''
            };
            const districtCoords = mapDistrictToCoordinates(locationDetails.district);
            if (districtCoords) {
                locationDetails.lat = districtCoords.lat;
                locationDetails.lon = districtCoords.lon;
            }
        }

        const profileCheck = await db.query(
            'SELECT id FROM farmer_profiles WHERE user_id = $1',
            [req.user.id]
        );

        if (profileCheck.rows.length > 0) {
            // Update existing profile
            const profileFields = [];
            const profileValues = [];
            let profileParamCount = 1;

            if (locationDetails) {
                profileFields.push(`location_details = $${profileParamCount++}::jsonb`);
                profileValues.push(JSON.stringify(locationDetails));
            }

            if (citizenship_number !== undefined) {
                profileFields.push(`citizenship_number = $${profileParamCount++}`);
                profileValues.push(citizenship_number);
            }

            if (experience_years !== undefined) {
                profileFields.push(`experience_years = $${profileParamCount++}`);
                profileValues.push(experience_years);
            }

            if (education_level !== undefined) {
                profileFields.push(`education_level = $${profileParamCount++}`);
                profileValues.push(education_level);
            }

            if (language_preference !== undefined) {
                profileFields.push(`language_preference = $${profileParamCount++}`);
                profileValues.push(language_preference);
            }

            if (profileFields.length > 0) {
                profileValues.push(req.user.id);
                const profileUpdateQuery = `UPDATE farmer_profiles SET ${profileFields.join(', ')} WHERE user_id = $${profileParamCount}`;
                await db.query(profileUpdateQuery, profileValues);
            }
        } else {
            // Create new profile
            await db.query(
                `INSERT INTO farmer_profiles (user_id, location_details, citizenship_number, experience_years, education_level, language_preference) 
                 VALUES ($1, $2::jsonb, $3, $4, $5, $6)`,
                [
                    req.user.id,
                    locationDetails ? JSON.stringify(locationDetails) : null,
                    citizenship_number || null,
                    experience_years || 0,
                    education_level || null,
                    language_preference || 'Nepali'
                ]
            );
        }

        // Return updated profile
        const updatedProfile = await db.query(
            `SELECT u.id, u.name, u.phone, u.email, u.role, 
                    fp.citizenship_number, fp.location_details, fp.experience_years, 
                    fp.education_level, fp.language_preference
             FROM users u
             LEFT JOIN farmer_profiles fp ON u.id = fp.user_id
             WHERE u.id = $1`,
            [req.user.id]
        );

        res.json({
            success: true,
            data: updatedProfile.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getProfile, updateProfile };

