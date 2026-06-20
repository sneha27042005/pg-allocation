const express = require('express');
const router = express.Router();
const {
    getAllPGs, getPGFullDetails, getPGBasicDetails,
    addReview, toggleSavePG, getSavedPGs,
    addPG, updatePG, deletePG, getAdminStats
} = require('../controllers/pgController');
const { protect, checkSubscription, adminOnly, protectOptional } = require('../middleware/authMiddleware');

// ── IMPORTANT: Static routes BEFORE dynamic /:id routes ──────
// Admin stats (must come before /:id to avoid 'admin' being matched as an id)
router.get('/admin/stats', protect, adminOnly, getAdminStats);

// Saved PGs
router.get('/user/saved', protect, getSavedPGs);

// Public routes (basic info, no auth required, but optional for masking)
router.get('/', protectOptional, getAllPGs);
router.get('/:id/basic', protectOptional, getPGBasicDetails);

// Protected routes (requires login only)
router.post('/:id/save', protect, toggleSavePG);

// Subscription-gated routes
router.get('/:id/full', protect, checkSubscription, getPGFullDetails);
router.post('/:id/review', protect, checkSubscription, addReview);

// Admin-only CRUD
router.post('/', protect, adminOnly, addPG);
router.put('/:id', protect, adminOnly, updatePG);
router.delete('/:id', protect, adminOnly, deletePG);

module.exports = router;