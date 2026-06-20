/**
 * User model helpers — PostgreSQL
 * All queries return plain JS objects (camelCase normalised for the frontend).
 */
const { pool } = require('../config/db');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

/** Map a DB row to the shape the frontend expects */
function rowToUser(row) {
    if (!row) return null;
    return {
        _id: row.id,
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        phone: row.phone,
        college: row.college,
        department: row.department,
        year: row.year,
        role: row.role,
        isApproved: row.is_approved,
        isPaid: row.is_subscribed,
        subscriptionExpiry: row.subscription_expiry,
        createdAt: row.created_at,
    };
}

const User = {
    /** Find a user by email */
    async findByEmail(email) {
        const { rows } = await pool.query(
            'SELECT * FROM users WHERE email = $1 LIMIT 1',
            [email.toLowerCase()]
        );
        return rows[0] || null;
    },

    /** Find a user by id */
    async findById(id) {
        const { rows } = await pool.query(
            'SELECT * FROM users WHERE id = $1 LIMIT 1',
            [id]
        );
        return rows[0] || null;
    },

    /** Create a new user, returns the raw DB row */
    async create({ fullName, email, phone, password, department, year, role = 'student', isApproved = false }) {
        const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
        const { rows } = await pool.query(
            `INSERT INTO users (full_name, email, phone, password_hash, department, year, role, is_approved)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [fullName, email.toLowerCase(), phone, password_hash, department, year, role, isApproved]
        );
        return rows[0];
    },

    /** Compare plain password against stored hash */
    async comparePassword(plainPassword, hash) {
        return bcrypt.compare(plainPassword, hash);
    },

    /** Mark user as subscribed */
    async activateSubscription(userId) {
        const expiry = new Date();
        expiry.setFullYear(expiry.getFullYear() + 1);
        const { rows } = await pool.query(
            `UPDATE users
             SET is_subscribed = TRUE, subscription_expiry = $2
             WHERE id = $1
             RETURNING *`,
            [userId, expiry]
        );
        return rows[0];
    },

    /** Count documents (admin stats) */
    async count(where = '') {
        const { rows } = await pool.query(
            `SELECT COUNT(*)::int AS total FROM users ${where}`
        );
        return rows[0].total;
    },

    /** Expose the mapper */
    rowToUser,
};

module.exports = User;