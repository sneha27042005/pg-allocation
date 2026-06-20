const express = require('express');
const router = express.Router();
const { getMyPG, updateMyPG, uploadPGImages } = require('../controllers/ownerController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// All owner dashboard routes require a valid JWT
router.use(protect);

router.get('/my-pg', getMyPG);
router.put('/my-pg', updateMyPG);

// Upload images/documents route
router.post('/my-pg/upload', upload.array('files', 5), uploadPGImages);

module.exports = router;
