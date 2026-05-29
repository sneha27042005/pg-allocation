const express = require('express');
const router = express.Router();
const {
    getAllPGs, getPGFullDetails, getPGBasicDetails,
    addReview, toggleSavePG, getSavedPGs,
    addPG, updatePG, deletePG, getAdminStats
} = require('../controllers/pgController');
const { protect, checkSubscription, adminOnly } = require('../middleware/authMiddleware');

// Public routes (basic info)
router.get('/', getAllPGs);
router.get('/:id/basic', getPGBasicDetails);

// Protected routes (requires login)
router.get('/user/saved', protect, getSavedPGs);
router.post('/:id/save', protect, toggleSavePG);

// Subscription required routes
router.get('/:id/full', protect, checkSubscription, getPGFullDetails);
router.post('/:id/review', protect, checkSubscription, addReview);

// Admin routes
router.post('/', protect, adminOnly, addPG);
router.put('/:id', protect, adminOnly, updatePG);
router.delete('/:id', protect, adminOnly, deletePG);
router.get('/admin/stats', protect, adminOnly, getAdminStats);

module.exports = router;