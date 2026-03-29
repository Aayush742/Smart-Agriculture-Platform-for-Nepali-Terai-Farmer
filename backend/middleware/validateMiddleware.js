const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const errorMessages = errors.array().map(err => {
            // Create user-friendly field names
            const fieldNames = {
                'name': 'Full Name',
                'phone': 'Phone Number',
                'email': 'Email',
                'password': 'Password',
                'address': 'Address',
                'phoneOrEmail': 'Phone Number or Email'
            };

            return {
                field: err.path,
                fieldName: fieldNames[err.path] || err.path,
                message: err.msg
            };
        });

        return res.status(400).json({
            message: `Validation failed: ${errorMessages.map(e => e.fieldName).join(', ')}`,
            errors: errorMessages
        });
    }
    next();
};

module.exports = validate;
