const User = require('../models/User');
const jwt = require('jsonwebtoken');

// ── Helpers ──────────────────────────────────────────────────
const generateToken = (id) =>
    jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

const buildResponse = (row, token) => {
    const u = User.rowToUser(row);
    return { ...u, token };
};

// ── @route POST /api/auth/register ───────────────────────────
const registerUser = async (req, res) => {
    try {
        const { fullName, email, phone, password, department, year } = req.body;

        if (!fullName || !email || !phone || !password) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        // Duplicate email check
        const existing = await User.findByEmail(email);
        if (existing) {
            return res.status(400).json({ message: 'User already exists with this email' });
        }

        const row = await User.create({ fullName, email, phone, password, department, year });

        res.status(201).json(buildResponse(row, generateToken(row.id)));
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ message: 'Server error during registration', error: error.message });
    }
};

// ── @route POST /api/auth/login ───────────────────────────────
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const row = await User.findByEmail(email);
        if (!row) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const valid = await User.comparePassword(password, row.password_hash);
        if (!valid) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        res.json(buildResponse(row, generateToken(row.id)));
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
};

// ── @route GET /api/auth/profile ─────────────────────────────
const getProfile = async (req, res) => {
    try {
        const row = await User.findById(req.user.id);
        if (!row) return res.status(404).json({ message: 'User not found' });
        res.json(User.rowToUser(row));
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

// ── @route PUT /api/auth/profile ─────────────────────────────
const updateProfile = async (req, res) => {
    try {
        const { pool } = require('../config/db');
        const { fullName, phone, department, year } = req.body;

        const { rows } = await pool.query(
            `UPDATE users
             SET full_name = COALESCE($1, full_name),
                 phone     = COALESCE($2, phone),
                 department= COALESCE($3, department),
                 year      = COALESCE($4, year)
             WHERE id = $5
             RETURNING *`,
            [fullName, phone, department, year, req.user.id]
        );

        if (!rows[0]) return res.status(404).json({ message: 'User not found' });

        res.json(buildResponse(rows[0], generateToken(rows[0].id)));
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { registerUser, loginUser, getProfile, updateProfile };