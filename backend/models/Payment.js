/**
 * Payment (Subscription) model helpers — PostgreSQL
 */
const { pool } = require('../config/db');

const Payment = {
    async create({ userId, amount, status = 'pending', orderId = null, paymentId = null, method = 'simulated' }) {
        const { rows } = await pool.query(
            `INSERT INTO subscriptions (user_id, amount, status, order_id, payment_id, method)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [userId, amount, status, orderId, paymentId, method]
        );
        return rows[0];
    },

    async findByUserId(userId) {
        const { rows } = await pool.query(
            `SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY created_at DESC`,
            [userId]
        );
        return rows;
    },

    async countPaid() {
        const { rows } = await pool.query(
            `SELECT COUNT(*)::int AS total FROM subscriptions WHERE status IN ('paid', 'simulated')`
        );
        return rows[0].total;
    },

    async totalRevenue() {
        const { rows } = await pool.query(
            `SELECT COALESCE(SUM(amount), 0)::numeric AS total
             FROM subscriptions
             WHERE status IN ('paid', 'simulated')`
        );
        return parseFloat(rows[0].total);
    },
};

module.exports = Payment;