/**
 * Owner Dashboard Controller — Phase 6
 * Endpoints for authenticated, approved owners to manage their PG listing.
 */
const { pool } = require('../config/db');
const { rowToPGFull } = require('../models/PG');

// ─────────────────────────────────────────────────────────────
// @desc  Get the PG listing linked to the logged-in owner
// @route GET /api/owner/my-pg
// @access Owner (approved)
// ─────────────────────────────────────────────────────────────
const getMyPG = async (req, res) => {
    try {
        const ownerEmail = req.user.email;

        const { rows } = await pool.query(
            `SELECT id, name, description,
                    street, area, city, district, state, pincode,
                    latitude, longitude,
                    owner_name, contact_number, owner_email,
                    price_single, price_double, price_triple, price_four,
                    gender, total_capacity, vacant_space, distance, distance_meters,
                    amenities, rules, images, nearby_places,
                    average_rating, total_reviews, is_verified, is_active,
                    created_at
             FROM pg_listings
             WHERE owner_email = $1 AND is_active = TRUE
             LIMIT 1`,
            [ownerEmail]
        );

        if (!rows[0]) {
            return res.status(404).json({
                message: 'No PG listing found linked to your account. Please contact the administrator.',
                hasPG: false,
            });
        }

        // Return the full PG data for the owner to edit
        const pg = rows[0];
        res.json({
            hasPG: true,
            pg: {
                id: pg.id,
                name: pg.name,
                description: pg.description,
                street: pg.street,
                area: pg.area,
                city: pg.city,
                district: pg.district,
                state: pg.state,
                pincode: pg.pincode,
                latitude: parseFloat(pg.latitude),
                longitude: parseFloat(pg.longitude),
                ownerName: pg.owner_name,
                contactNumber: pg.contact_number,
                ownerEmail: pg.owner_email,
                priceSingle: pg.price_single,
                priceDouble: pg.price_double,
                priceTriple: pg.price_triple,
                priceFour: pg.price_four,
                gender: pg.gender,
                totalCapacity: pg.total_capacity,
                vacantSpace: pg.vacant_space,
                distance: pg.distance,
                amenities: pg.amenities || [],
                rules: pg.rules || [],
                images: pg.images || [],
                averageRating: parseFloat(pg.average_rating) || 0,
                totalReviews: pg.total_reviews,
                isVerified: pg.is_verified,
                isActive: pg.is_active,
                createdAt: pg.created_at,
            },
        });
    } catch (error) {
        console.error('getMyPG error:', error);
        res.status(500).json({ message: 'Error fetching your PG listing' });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Update fields on the owner's linked PG
// @route PUT /api/owner/my-pg
// @access Owner (approved)
// ─────────────────────────────────────────────────────────────
const updateMyPG = async (req, res) => {
    try {
        const ownerEmail = req.user.email;

        // Only allow owners to update specific safe fields
        const editableFields = {
            contact_number: req.body.contactNumber,
            owner_name:     req.body.ownerName,
            price_single:   req.body.priceSingle,
            price_double:   req.body.priceDouble,
            price_triple:   req.body.priceTriple,
            price_four:     req.body.priceFour,
            vacant_space:   req.body.vacantSpace,
            total_capacity: req.body.totalCapacity,
            description:    req.body.description,
            amenities:      req.body.amenities,
            rules:          req.body.rules,
        };

        // Build dynamic SET clause only for fields that were sent
        const sets = [];
        const vals = [];
        let pIdx = 1;

        for (const [col, val] of Object.entries(editableFields)) {
            if (val !== undefined && val !== null) {
                sets.push(`${col} = $${pIdx}`);
                vals.push(val);
                pIdx++;
            }
        }

        if (sets.length === 0) {
            return res.status(400).json({ message: 'No valid fields provided for update' });
        }

        // Ensure the owner can only update THEIR OWN PG
        vals.push(ownerEmail);
        const { rows } = await pool.query(
            `UPDATE pg_listings
             SET ${sets.join(', ')}
             WHERE owner_email = $${pIdx} AND is_active = TRUE
             RETURNING id, name, contact_number, vacant_space, price_double`,
            vals
        );

        if (!rows[0]) {
            return res.status(404).json({ message: 'No PG listing found linked to your account' });
        }

        res.json({
            message: 'PG listing updated successfully',
            pg: rows[0],
        });
    } catch (error) {
        console.error('updateMyPG error:', error);
        res.status(500).json({ message: 'Error updating PG listing', error: error.message });
    }
};

// ─────────────────────────────────────────────────────────────
// @desc  Upload images and documents for the owner's PG
// @route POST /api/owner/my-pg/upload
// @access Owner (approved)
// ─────────────────────────────────────────────────────────────
const uploadPGImages = async (req, res) => {
    try {
        const ownerEmail = req.user.email;
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ message: 'No files were uploaded.' });
        }

        const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5000';
        const newImageUrls = req.files.map(file => `${baseUrl}/uploads/${file.filename}`);

        // Append to the existing images array
        const { rows } = await pool.query(
            `UPDATE pg_listings
             SET images = array_cat(images, $1)
             WHERE owner_email = $2 AND is_active = TRUE
             RETURNING id, name, images`,
            [newImageUrls, ownerEmail]
        );

        if (!rows[0]) {
            return res.status(404).json({ message: 'No PG listing found linked to your account' });
        }

        res.json({
            message: 'Files uploaded successfully',
            images: rows[0].images,
        });
    } catch (error) {
        console.error('uploadPGImages error:', error);
        res.status(500).json({ message: 'Error uploading files', error: error.message });
    }
};

module.exports = { getMyPG, updateMyPG, uploadPGImages };
