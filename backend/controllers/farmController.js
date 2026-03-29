const db = require('../config/db');

// @desc    Add a new farm
// @route   POST /api/farms
// @access  Private (Farmer)
const addFarm = async (req, res, next) => {
    const { location_name, area_size, soil_type, current_crop_id } = req.body;

    try {
        const result = await db.query(
            'INSERT INTO farms (farmer_id, location_name, area_size_sqm, soil_type, current_crop_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [req.user.id, location_name, area_size, soil_type, current_crop_id]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        next(error);
    }
};

// @desc    Get user's farms
// @route   GET /api/farms
// @access  Private (Farmer)
const getMyFarms = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT f.*, c.name as crop_name 
       FROM farms f 
       LEFT JOIN crops c ON f.current_crop_id = c.id 
       WHERE f.farmer_id = $1`,
            [req.user.id]
        );
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

module.exports = { addFarm, getMyFarms };
