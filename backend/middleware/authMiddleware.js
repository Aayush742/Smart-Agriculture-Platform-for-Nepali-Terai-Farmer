const jwt = require('jsonwebtoken');
const db = require('../config/db');

const protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            const user = await db.query('SELECT id, name, phone, role FROM users WHERE id = $1', [decoded.id]);
            
            if (!user || !user.rows || user.rows.length === 0) {
                res.status(401);
                return res.json({ message: 'Not authorized, user not found' });
            }

            req.user = user.rows[0];

            if (!req.user) {
                res.status(401);
                return res.json({ message: 'Not authorized, user not found' });
            }

            next();
        } catch (error) {
            console.error('Auth middleware error:', error);
            if (error.name === 'TokenExpiredError') {
                res.status(401);
                return res.json({ message: 'Session expired, please login again', code: 'TOKEN_EXPIRED' });
            }
            if (error.name === 'JsonWebTokenError') {
                res.status(401);
                return res.json({ message: 'Not authorized, invalid token' });
            }
            res.status(401);
            return res.json({ message: 'Not authorized, token failed' });
        }
    } else {
        res.status(401);
        return res.json({ message: 'Not authorized, no token' });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            res.status(403);
            return res.json({ message: `Role ${req.user.role} is not authorized to access this route` });
        }
        next();
    };
};

module.exports = { protect, authorize };
