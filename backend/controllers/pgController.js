const { pool } = require('../config/db');
const { rowToPGCard, rowToPGBasic, rowToPGFull } = require('../models/PG');

// ─────────────────────────────────────────────────────────────
// @desc  Get all PGs with search, filter, sort, pagination
// @route GET /api/pg
// ─────────────────────────────────────────────────────────────
const getAllPGs = async (req, res) => {
    try {
        const {
            search, gender, amenities, sort,
            page = 1, limit = 12
        } = req.query;

        const conditions = ['is_active = TRUE'];
        const params = [];
        let pIdx = 1;

        if (search) {
            conditions.push(
                `to_tsvector('english', coalesce(name,'') || ' ' || coalesce(area,'') || ' ' || coalesce(description,''))
                 @@ plainto_tsquery('english', $${pIdx})`
            );
            params.push(search);
            pIdx++;
        }

        if (gender && gender !== 'all') {
            conditions.push(`gender = $${pIdx}`);
            params.push(gender);
            pIdx++;
        }

        if (amenities) {
            const list = amenities.split(',').map(a => a.trim()).filter(Boolean);
            if (list.length > 0) {
                conditions.push(`amenities @> $${pIdx}::text[]`);
                params.push(list);
                pIdx++;
            }
        }

        const WHERE = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Sort
        const sortMap = {
            rating:     'average_rating DESC, created_at DESC',
            price_low:  'price_double ASC',
            price_high: 'price_double DESC',
            newest:     'created_at DESC',
            distance:   'distance_meters ASC',
        };
        const ORDER = sortMap[sort] || sortMap.rating;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        // Count total
        const countRes = await pool.query(
            `SELECT COUNT(*)::int AS total FROM pg_listings ${WHERE}`,
            params
        );
        const totalPGs = countRes.rows[0].total;

        // Fetch page
        const dataRes = await pool.query(
            `SELECT id, name, area, city, gender,
                    price_single, price_double, price_triple, price_four,
                    amenities, images, average_rating, total_reviews,
                    total_capacity, vacant_space, distance, distance_meters,
                    is_verified, contact_number
             FROM pg_listings
             ${WHERE}
             ORDER BY ${ORDER}
             LIMIT $${pIdx} OFFSET $${pIdx + 1}`,
            [...params, parseInt(limit), offset]
        );

        let isSubscribed = false;
        if (req.user) {
            if (req.user.role === 'admin' || req.user.role === 'owner') {
                isSubscribed = true;
            } else if (req.user.isPaid) {
                const expiry = req.user._rawRow?.subscription_expiry;
                if (!expiry || new Date() <= new Date(expiry)) {
                    isSubscribed = true;
                }
            }
        }

        const pgs = dataRes.rows.map(row => {
            const card = rowToPGCard(row);
            if (isSubscribed) {
                card.contactNumber = row.contact_number;
                card.isMasked = false;
            } else {
                card.name = "Verified PG Accommodation";
                card.contactNumber = null;
                card.isMasked = true;
            }
            return card;
        });

        res.json({
            pgs,
            currentPage: parseInt(page),
            totalPages: Math.ceil(totalPGs / parseInt(limit)),
            totalPGs,
        });
    } catch (error) {
        console.error('getAllPGs error:', error);
        res.status(500).json({ message: 'Error fetching PGs' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Get PG basic details (no contact, no map — paywall)
// @route GET /api/pg/:id/basic
// ─────────────────────────────────────────────────────────────
const getPGBasicDetails = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, name, description, area, city, gender,
                    price_single, price_double, price_triple, price_four,
                    amenities, images, average_rating, total_reviews,
                    total_capacity, vacant_space, distance, is_verified, contact_number
             FROM pg_listings
             WHERE id = $1 AND is_active = TRUE`,
            [req.params.id]
        );
        if (!rows[0]) return res.status(404).json({ message: 'PG not found' });

        let isSubscribed = false;
        if (req.user) {
            if (req.user.role === 'admin' || req.user.role === 'owner') {
                isSubscribed = true;
            } else if (req.user.isPaid) {
                const expiry = req.user._rawRow?.subscription_expiry;
                if (!expiry || new Date() <= new Date(expiry)) {
                    isSubscribed = true;
                }
            }
        }

        const pg = rowToPGBasic(rows[0]);
        if (!isSubscribed) {
            pg.name = "Verified PG Accommodation";
            pg.contactNumber = null;
            pg.isMasked = true;
        } else {
            pg.contactNumber = rows[0].contact_number;
            pg.isMasked = false;
        }

        res.json(pg);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching PG details' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Get PG FULL details (paid subscribers only)
// @route GET /api/pg/:id/full
// ─────────────────────────────────────────────────────────────
const getPGFullDetails = async (req, res) => {
    try {
        const pgRes = await pool.query(
            `SELECT id, name, description,
                    street, area, city, district, state, pincode,
                    latitude, longitude,
                    owner_name, contact_number, owner_email,
                    price_single, price_double, price_triple, price_four,
                    gender, total_capacity, vacant_space, distance, distance_meters,
                    amenities, rules, images, nearby_places,
                    average_rating, total_reviews, is_verified
             FROM pg_listings
             WHERE id = $1 AND is_active = TRUE`,
            [req.params.id]
        );
        if (!pgRes.rows[0]) return res.status(404).json({ message: 'PG not found' });

        // Fetch reviews with user details
        const revRes = await pool.query(
            `SELECT r.id, r.rating, r.comment, r.created_at,
                    u.full_name, u.department
             FROM reviews r
             JOIN users u ON u.id = r.user_id
             WHERE r.pg_id = $1
             ORDER BY r.created_at DESC
             LIMIT 20`,
            [req.params.id]
        );

        const reviews = revRes.rows.map(r => ({
            id: r.id,
            rating: r.rating,
            comment: r.comment,
            createdAt: r.created_at,
            user: { fullName: r.full_name, department: r.department },
        }));

        res.json(rowToPGFull(pgRes.rows[0], reviews));
    } catch (error) {
        console.error('getPGFullDetails error:', error);
        res.status(500).json({ message: 'Error fetching PG details' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Add a review (subscription required)
// @route POST /api/pg/:id/review
// ─────────────────────────────────────────────────────────────
const addReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const pgId = req.params.id;
        const userId = req.user.id;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'Rating must be between 1 and 5' });
        }

        // Upsert (update if already reviewed)
        const { rows } = await pool.query(
            `INSERT INTO reviews (pg_id, user_id, rating, comment)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (pg_id, user_id) DO UPDATE
               SET rating = EXCLUDED.rating,
                   comment = EXCLUDED.comment
             RETURNING *`,
            [pgId, userId, parseInt(rating), comment]
        );

        // Fetch updated avg
        const avgRes = await pool.query(
            'SELECT average_rating FROM pg_listings WHERE id = $1',
            [pgId]
        );

        res.status(201).json({
            message: 'Review submitted successfully',
            averageRating: parseFloat(avgRes.rows[0]?.average_rating) || 0,
        });
    } catch (error) {
        console.error('addReview error:', error);
        res.status(500).json({ message: 'Error adding review' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Add new PG (Admin only)
// @route POST /api/pg
// ─────────────────────────────────────────────────────────────
const addPG = async (req, res) => {
    try {
        const {
            name, description,
            street, area, city = 'Thalassery', district = 'Kannur',
            state = 'Kerala', pincode,
            latitude, longitude,
            owner_name, contact_number, owner_email,
            price_single = 0, price_double = 0, price_triple = 0, price_four = 0,
            gender, total_capacity, vacant_space,
            distance, distance_meters = 99999,
            amenities = [], rules = [], images = [], nearby_places = [],
            is_verified = false,
        } = req.body;

        const { rows } = await pool.query(
            `INSERT INTO pg_listings
             (name, description, street, area, city, district, state, pincode,
              latitude, longitude,
              owner_name, contact_number, owner_email,
              price_single, price_double, price_triple, price_four,
              gender, total_capacity, vacant_space,
              distance, distance_meters,
              amenities, rules, images, nearby_places,
              is_verified, added_by)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,
                     $18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28)
             RETURNING id, name`,
            [
                name, description, street, area, city, district, state, pincode,
                latitude, longitude,
                owner_name, contact_number, owner_email,
                price_single, price_double, price_triple, price_four,
                gender, total_capacity, vacant_space,
                distance, distance_meters,
                amenities, rules, images, JSON.stringify(nearby_places),
                is_verified, req.user.id,
            ]
        );
        res.status(201).json({ message: 'PG added successfully', pg: rows[0] });
    } catch (error) {
        console.error('addPG error:', error);
        res.status(500).json({ message: 'Error adding PG', error: error.message });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Update PG (Admin only)
// @route PUT /api/pg/:id
// ─────────────────────────────────────────────────────────────
const updatePG = async (req, res) => {
    try {
        // Build dynamic SET clause
        const allowed = [
            'name','description','street','area','city','district','state','pincode',
            'latitude','longitude','owner_name','contact_number','owner_email',
            'price_single','price_double','price_triple','price_four',
            'gender','total_capacity','vacant_space','distance','distance_meters',
            'amenities','rules','images','nearby_places','is_verified','is_active',
        ];

        const sets = [];
        const vals = [];
        let pIdx = 1;

        for (const key of allowed) {
            if (req.body[key] !== undefined) {
                sets.push(`${key} = $${pIdx}`);
                vals.push(key === 'nearby_places' ? JSON.stringify(req.body[key]) : req.body[key]);
                pIdx++;
            }
        }

        if (sets.length === 0) {
            return res.status(400).json({ message: 'No valid fields provided' });
        }

        vals.push(req.params.id);
        const { rows } = await pool.query(
            `UPDATE pg_listings SET ${sets.join(', ')} WHERE id = $${pIdx} RETURNING id, name`,
            vals
        );

        if (!rows[0]) return res.status(404).json({ message: 'PG not found' });
        res.json({ message: 'PG updated successfully', pg: rows[0] });
    } catch (error) {
        res.status(500).json({ message: 'Error updating PG' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Delete PG (Admin only)
// @route DELETE /api/pg/:id
// ─────────────────────────────────────────────────────────────
const deletePG = async (req, res) => {
    try {
        const { rows } = await pool.query(
            'UPDATE pg_listings SET is_active = FALSE WHERE id = $1 RETURNING id',
            [req.params.id]
        );
        if (!rows[0]) return res.status(404).json({ message: 'PG not found' });
        res.json({ message: 'PG deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting PG' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Admin dashboard stats
// @route GET /api/pg/admin/stats
// ─────────────────────────────────────────────────────────────
const getAdminStats = async (req, res) => {
    try {
        const [pgRes, userRes, paidRes, revRes] = await Promise.all([
            pool.query(`SELECT
                COUNT(*)::int AS total_pgs,
                COUNT(*) FILTER (WHERE is_active) ::int AS active_pgs
                FROM pg_listings`),
            pool.query(`SELECT
                COUNT(*) FILTER (WHERE role = 'student')::int AS total_users,
                COUNT(*) FILTER (WHERE is_subscribed = TRUE AND role = 'student')::int AS paid_users
                FROM users`),
            pool.query(`SELECT COUNT(*)::int AS total FROM subscriptions WHERE status IN ('paid','simulated')`),
            pool.query(`SELECT COALESCE(SUM(amount),0)::numeric AS revenue FROM subscriptions WHERE status IN ('paid','simulated')`),
        ]);

        res.json({
            totalPGs: pgRes.rows[0].total_pgs,
            activePGs: pgRes.rows[0].active_pgs,
            totalUsers: userRes.rows[0].total_users,
            paidUsers: userRes.rows[0].paid_users,
            totalPayments: paidRes.rows[0].total,
            totalRevenue: parseFloat(revRes.rows[0].revenue),
        });
    } catch (error) {
        console.error('getAdminStats error:', error);
        res.status(500).json({ message: 'Error fetching stats' });
    }
};

// Stub: saved PGs (future feature)
const getSavedPGs = async (req, res) => res.json([]);
const toggleSavePG = async (req, res) => res.json({ message: 'Feature coming soon', saved: false });

module.exports = {
    getAllPGs, getPGFullDetails, getPGBasicDetails,
    addReview, toggleSavePG, getSavedPGs,
    addPG, updatePG, deletePG, getAdminStats,
};