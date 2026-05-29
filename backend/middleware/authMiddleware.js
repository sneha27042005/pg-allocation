const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - Authentication
const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');

            if (!req.user) {
                return res.status(401).json({ message: 'User not found' });
            }

            next();
        } catch (error) {
            return res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        return res.status(401).json({ message: 'Not authorized, no token provided' });
    }
};

// Check if user has paid subscription
const checkSubscription = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        
        if (user.role === 'admin') {
            return next(); // Admin bypasses payment check
        }

        if (!user.isPaid || !user.subscriptionExpiry || new Date() > user.subscriptionExpiry) {
            return res.status(403).json({ 
                message: 'Subscription required. Please pay the subscription fee to access PG details.',
                requiresPayment: true
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({ message: 'Server error checking subscription' });
    }
};

// Admin only middleware
const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        return res.status(403).json({ message: 'Admin access required' });
    }
};

module.exports = { protect, checkSubscription, adminOnly };