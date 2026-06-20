const Payment = require('../models/Payment');
const User = require('../models/User');

// ─────────────────────────────────────────────────────────────
// @desc  Simulate payment (testing — no Razorpay needed)
// @route POST /api/payment/simulate
// ─────────────────────────────────────────────────────────────
const simulatePayment = async (req, res) => {
    try {
        const fee = parseInt(process.env.SUBSCRIPTION_FEE) || 199;

        // Activate subscription in users table
        const updatedRow = await User.activateSubscription(req.user.id);

        // Record the payment
        await Payment.create({
            userId: req.user.id,
            amount: fee,
            status: 'simulated',
            method: 'simulated',
        });

        const userObj = User.rowToUser(updatedRow);

        res.json({
            success: true,
            message: 'Payment successful! You now have full access to all PG details.',
            subscriptionExpiry: userObj.subscriptionExpiry,
            isPaid: true,
            user: userObj,
        });
    } catch (error) {
        console.error('simulatePayment error:', error);
        res.status(500).json({ message: 'Error processing payment' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Get payment / subscription status
// @route GET /api/payment/status
// ─────────────────────────────────────────────────────────────
const getPaymentStatus = async (req, res) => {
    try {
        const row = await User.findById(req.user.id);
        const payments = await Payment.findByUserId(req.user.id);

        res.json({
            isPaid: row.is_subscribed,
            subscriptionExpiry: row.subscription_expiry,
            isActive: row.is_subscribed && row.subscription_expiry
                ? new Date() < new Date(row.subscription_expiry)
                : false,
            payments,
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching payment status' });
    }
};

// Stub for create-order (Razorpay — not implemented in local mode)
const createOrder = async (req, res) => {
    res.status(501).json({
        message: 'Live payment not configured. Use /api/payment/simulate for testing.'
    });
};

const verifyPayment = async (req, res) => {
    res.status(501).json({
        message: 'Live payment not configured. Use /api/payment/simulate for testing.'
    });
};

module.exports = { createOrder, verifyPayment, simulatePayment, getPaymentStatus };