const Razorpay = require('razorpay');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const User = require('../models/User');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

// @desc    Create payment order
// @route   POST /api/payment/create-order
const createOrder = async (req, res) => {
    try {
        const amount = parseInt(process.env.SUBSCRIPTION_FEE) * 100; // Convert to paise

        const options = {
            amount: amount,
            currency: 'INR',
            receipt: `receipt_${Date.now()}`,
            notes: {
                userId: req.user._id.toString(),
                purpose: 'PG Finder Subscription'
            }
        };

        const order = await razorpay.orders.create(options);

        // Save payment record
        await Payment.create({
            user: req.user._id,
            orderId: order.id,
            amount: amount / 100,
            status: 'created'
        });

        res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID
        });
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ message: 'Error creating payment order' });
    }
};

// @desc    Verify payment
// @route   POST /api/payment/verify
const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        // Verify signature
        const sign = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSign = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(sign)
            .digest('hex');

        if (razorpay_signature === expectedSign) {
            // Update payment record
            await Payment.findOneAndUpdate(
                { orderId: razorpay_order_id },
                {
                    paymentId: razorpay_payment_id,
                    signature: razorpay_signature,
                    status: 'paid'
                }
            );

            // Update user subscription
            const subscriptionExpiry = new Date();
            subscriptionExpiry.setFullYear(subscriptionExpiry.getFullYear() + 1); // 1 year subscription

            await User.findByIdAndUpdate(req.user._id, {
                isPaid: true,
                paymentId: razorpay_payment_id,
                paymentDate: new Date(),
                subscriptionExpiry: subscriptionExpiry
            });

            res.json({
                success: true,
                message: 'Payment verified successfully! You now have full access.',
                subscriptionExpiry: subscriptionExpiry
            });
        } else {
            await Payment.findOneAndUpdate(
                { orderId: razorpay_order_id },
                { status: 'failed' }
            );

            res.status(400).json({ success: false, message: 'Payment verification failed' });
        }
    } catch (error) {
        console.error('Verify payment error:', error);
        res.status(500).json({ message: 'Error verifying payment' });
    }
};

// @desc    Simulate payment (for testing without Razorpay)
// @route   POST /api/payment/simulate
const simulatePayment = async (req, res) => {
    try {
        const subscriptionExpiry = new Date();
        subscriptionExpiry.setFullYear(subscriptionExpiry.getFullYear() + 1);

        // Create payment record
        await Payment.create({
            user: req.user._id,
            orderId: `sim_order_${Date.now()}`,
            paymentId: `sim_pay_${Date.now()}`,
            amount: parseInt(process.env.SUBSCRIPTION_FEE),
            status: 'paid',
            method: 'simulated'
        });

        // Update user
        await User.findByIdAndUpdate(req.user._id, {
            isPaid: true,
            paymentId: `sim_pay_${Date.now()}`,
            paymentDate: new Date(),
            subscriptionExpiry: subscriptionExpiry
        });

        res.json({
            success: true,
            message: 'Payment successful! You now have full access to all PG details.',
            subscriptionExpiry: subscriptionExpiry
        });
    } catch (error) {
        console.error('Simulate payment error:', error);
        res.status(500).json({ message: 'Error processing payment' });
    }
};

// @desc    Get payment status
// @route   GET /api/payment/status
const getPaymentStatus = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        const payments = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 });

        res.json({
            isPaid: user.isPaid,
            subscriptionExpiry: user.subscriptionExpiry,
            isActive: user.isSubscriptionActive(),
            payments: payments
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching payment status' });
    }
};

module.exports = { createOrder, verifyPayment, simulatePayment, getPaymentStatus };