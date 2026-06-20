/**
 * Owner Auth Controller — Phase 6
 * Handles owner self-registration and approval-gated login.
 */
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) =>
    jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

const buildResponse = (row, token) => {
    const u = User.rowToUser(row);
    return { ...u, token };
};

// ─────────────────────────────────────────────────────────────
// @desc  Owner self-registration (is_approved = false)
// @route POST /api/auth/owner/register
// ─────────────────────────────────────────────────────────────
const registerOwner = async (req, res) => {
    try {
        const { fullName, email, phone, password } = req.body;

        if (!fullName || !email || !phone || !password) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        // Duplicate check
        const existing = await User.findByEmail(email);
        if (existing) {
            return res.status(400).json({ message: 'An account with this email already exists' });
        }

        // Create owner — NOT approved (pending admin verification)
        const row = await User.create({
            fullName,
            email,
            phone,
            password,
            role: 'owner',
            isApproved: false,   // Self-registered → needs admin approval
        });

        const owner = User.rowToUser(row);

        res.status(201).json({
            message: 'Registration successful! Your account is pending admin verification. You will be able to log in once approved.',
            owner: {
                id: owner.id,
                fullName: owner.fullName,
                email: owner.email,
                role: owner.role,
                isApproved: owner.isApproved,
            },
        });
    } catch (error) {
        console.error('Owner register error:', error);
        res.status(500).json({ message: 'Server error during registration', error: error.message });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Owner login — REJECTS if is_approved = false
// @route POST /api/auth/owner/login
// ─────────────────────────────────────────────────────────────
const loginOwner = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const row = await User.findByEmail(email);

        // User not found or not an owner
        if (!row || row.role !== 'owner') {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Password check
        const valid = await User.comparePassword(password, row.password_hash);
        if (!valid) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // ── CRUCIAL: Reject unapproved owners with 403 ──────
        if (!row.is_approved) {
            return res.status(403).json({
                message: 'Account pending admin verification. Please contact the administrator for approval.',
                isApproved: false,
            });
        }

        // Approved — issue JWT
        res.json(buildResponse(row, generateToken(row.id)));
    } catch (error) {
        console.error('Owner login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
};

module.exports = { registerOwner, loginOwner };
