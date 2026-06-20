const express = require('express');
const router = express.Router();
const { createOrder, verifyPayment, simulatePayment, getPaymentStatus } = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/create-order', protect, createOrder);
router.post('/verify', protect, verifyPayment);
router.post('/simulate', protect, simulatePayment);
router.get('/status', protect, getPaymentStatus);

module.exports = router;