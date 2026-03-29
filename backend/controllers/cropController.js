const db = require('../config/db');

// @desc    Add a new crop to catalog
// @route   POST /api/crops
// @access  Private (Admin/Expert)
const addCrop = async (req, res, next) => {
    const { name, variety, growth_duration } = req.body;

    try {
        const result = await db.query(
            'INSERT INTO crops (name, variety, growth_duration_days) VALUES ($1, $2, $3) RETURNING *',
            [name, variety, growth_duration]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        next(error);
    }
};

// @desc    Update crop information
// @route   PUT /api/crops/:id
// @access  Private (Admin/Expert)
const updateCrop = async (req, res, next) => {
    const { id } = req.params;
    const { name, variety, growth_duration } = req.body;

    try {
        const result = await db.query(
            'UPDATE crops SET name = $1, variety = $2, growth_duration_days = $3 WHERE id = $4 RETURNING *',
            [name, variety, growth_duration, id]
        );

        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('Crop not found');
        }

        res.json(result.rows[0]);
    } catch (error) {
        next(error);
    }
};

// @desc    Get all crops
// @route   GET /api/crops
// @access  Public
const getCrops = async (req, res, next) => {
    try {
        const result = await db.query('SELECT * FROM crops');
        res.json(result.rows);
    } catch (error) {
        next(error);
    }
};

module.exports = { addCrop, updateCrop, getCrops };
