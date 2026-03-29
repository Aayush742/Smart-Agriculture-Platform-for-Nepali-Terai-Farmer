const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { registerUser, loginUser } = require('../controllers/authController');
const validate = require('../middleware/validateMiddleware');

router.post('/register', [
    body('name').notEmpty().withMessage('Name is required').trim().escape(),
    body('phone').isLength({ min: 10, max: 15 }).withMessage('Valid phone number is required'),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('address').notEmpty().trim().withMessage('Address is required'),
    body('role').optional().isIn(['farmer', 'extension_officer', 'admin']),
    validate
], registerUser);

router.post('/login', [
    body('phoneOrEmail').notEmpty().withMessage('Phone number or email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    validate
], loginUser);

module.exports = router;
