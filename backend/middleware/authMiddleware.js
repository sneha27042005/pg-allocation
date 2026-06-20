const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ── Protect: verify JWT, attach req.user ────────────────────
const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            const row = await User.findById(decoded.id);
            if (!row) {
                return res.status(401).json({ message: 'User not found' });
            }

            // Attach a normalised user object (camelCase) to the request
            req.user = User.rowToUser(row);
            req.user._rawRow = row; // also keep raw row for subscription checks

            next();
        } catch (error) {
            return res.status(401).json({ message: 'Not authorized, token failed' });
        }
    } else {
        return res.status(401).json({ message: 'Not authorized, no token provided' });
    }
};

// ── checkSubscription: requires isPaid = true ────────────────
const checkSubscription = async (req, res, next) => {
    try {
        const row = req.user._rawRow;

        // Admins bypass subscription check
        if (row.role === 'admin') return next();

        const isPaid = row.is_subscribed;
        const expiry = row.subscription_expiry;

        if (!isPaid || !expiry || new Date() > new Date(expiry)) {
            return res.status(403).json({
                message: 'Subscription required. Please pay the subscription fee to access PG details.',
                requiresPayment: true,
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({ message: 'Server error checking subscription' });
    }
};

// ── adminOnly ────────────────────────────────────────────────
const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        return res.status(403).json({ message: 'Admin access required' });
    }
};

// ── Protect Optional: verify JWT if present, don't fail if not 
const protectOptional = async (req, res, next) => {
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const row = await User.findById(decoded.id);
            if (row) {
                req.user = User.rowToUser(row);
                req.user._rawRow = row;
            }
        } catch (error) {
            // Ignore errors, just proceed as unauthenticated
        }
    }
    next();
};

module.exports = { protect, checkSubscription, adminOnly, protectOptional };