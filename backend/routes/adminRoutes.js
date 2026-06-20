const express = require('express');
const router = express.Router();
const {
    createOwner,
    getAllOwners,
    setOwnerApproval,
    getPendingOwners,
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// All admin routes require valid JWT + admin role
router.use(protect, adminOnly);

// ── Owner Management ─────────────────────────────────────────
router.post('/create-owner',          createOwner);       // Manually create approved owner
router.get('/owners',                 getAllOwners);       // List all owners + their PG
router.get('/owners/pending',         getPendingOwners);  // List unapproved self-registered owners
router.put('/owners/:id/approve',     setOwnerApproval);  // Approve or reject a pending owner

module.exports = router;
