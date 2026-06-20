/**
 * Admin Controller — Phase 5
 * Protected endpoints for admin-only management operations.
 */
const User = require('../models/User');
const { pool } = require('../config/db');
const bcrypt = require('bcryptjs');

// ─────────────────────────────────────────────────────────────
// @desc  Manually create a pre-approved PG Owner account
// @route POST /api/admin/create-owner
// @access Admin only
// ─────────────────────────────────────────────────────────────
const createOwner = async (req, res) => {
    try {
        const {
            fullName, email, phone, password,
            pgName,          // optionally link to an existing PG listing by name
        } = req.body;

        if (!fullName || !email || !phone || !password) {
            return res.status(400).json({
                message: 'fullName, email, phone, and password are required'
            });
        }

        // Check for existing user
        const existing = await User.findByEmail(email);
        if (existing) {
            return res.status(400).json({ message: 'An account with this email already exists' });
        }

        // Create owner — pre-approved (is_approved: true)
        const row = await User.create({
            fullName,
            email,
            phone,
            password,
            role: 'owner',
            isApproved: true,      // Admin-created owners are immediately approved
        });

        const owner = User.rowToUser(row);

        // If a PG name was provided, link the owner to that PG
        let linkedPG = null;
        if (pgName) {
            const pgRes = await pool.query(
                `UPDATE pg_listings
                 SET owner_email = $1, added_by = $2
                 WHERE LOWER(name) = LOWER($3) AND is_active = TRUE
                 RETURNING id, name`,
                [email, row.id, pgName]
            );
            linkedPG = pgRes.rows[0] || null;
        }

        res.status(201).json({
            message: `Owner account created successfully${linkedPG ? ` and linked to "${linkedPG.name}"` : ''}`,
            owner,
            linkedPG,
        });
    } catch (error) {
        console.error('createOwner error:', error);
        res.status(500).json({ message: 'Server error creating owner account', error: error.message });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Get all PG Owners with their approval status
// @route GET /api/admin/owners
// @access Admin only
// ─────────────────────────────────────────────────────────────
const getAllOwners = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT u.id, u.full_name, u.email, u.phone, u.is_approved,
                    u.created_at,
                    p.id AS pg_id, p.name AS pg_name, p.area, p.is_active AS pg_active
             FROM users u
             LEFT JOIN pg_listings p ON p.owner_email = u.email AND p.is_active = TRUE
             WHERE u.role = 'owner'
             ORDER BY u.created_at DESC`
        );
        res.json({ owners: rows });
    } catch (error) {
        console.error('getAllOwners error:', error);
        res.status(500).json({ message: 'Error fetching owners' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Approve or reject a pending owner
// @route PUT /api/admin/owners/:id/approve
// @access Admin only
// ─────────────────────────────────────────────────────────────
const setOwnerApproval = async (req, res) => {
    try {
        const { approved } = req.body;
        if (typeof approved !== 'boolean') {
            return res.status(400).json({ message: '`approved` must be a boolean' });
        }

        const { rows } = await pool.query(
            `UPDATE users
             SET is_approved = $1
             WHERE id = $2 AND role = 'owner'
             RETURNING id, full_name, email, is_approved`,
            [approved, req.params.id]
        );

        if (!rows[0]) return res.status(404).json({ message: 'Owner not found' });

        res.json({
            message: `Owner ${approved ? 'approved' : 'rejected'} successfully`,
            owner: rows[0],
        });
    } catch (error) {
        res.status(500).json({ message: 'Error updating owner approval' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  List all pending (unapproved) owners
// @route GET /api/admin/owners/pending
// @access Admin only
// ─────────────────────────────────────────────────────────────
const getPendingOwners = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, full_name, email, phone, created_at
             FROM users
             WHERE role = 'owner' AND is_approved = FALSE
             ORDER BY created_at DESC`
        );
        res.json({ pendingOwners: rows, count: rows.length });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching pending owners' });
    }
};

module.exports = { createOwner, getAllOwners, setOwnerApproval, getPendingOwners };
