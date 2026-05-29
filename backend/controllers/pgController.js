const PG = require('../models/PG');

// @desc    Get all PGs (basic info - available without payment)
// @route   GET /api/pg
const getAllPGs = async (req, res) => {
    try {
        const {
            search, gender, minPrice, maxPrice,
            amenities, sort, page = 1, limit = 12
        } = req.query;

        let query = { isActive: true };

        // Search filter
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { 'address.area': { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        // Gender filter
        if (gender && gender !== 'all') {
            query.gender = gender;
        }

        // Price filter
        if (minPrice || maxPrice) {
            query['pricing.doubleSharing'] = {};
            if (minPrice) query['pricing.doubleSharing'].$gte = parseInt(minPrice);
            if (maxPrice) query['pricing.doubleSharing'].$lte = parseInt(maxPrice);
        }

        // Amenities filter
        if (amenities) {
            const amenityList = amenities.split(',');
            query.amenities = { $all: amenityList };
        }

        // Sort options
        let sortOption = {};
        switch (sort) {
            case 'price_low':
                sortOption = { 'pricing.doubleSharing': 1 };
                break;
            case 'price_high':
                sortOption = { 'pricing.doubleSharing': -1 };
                break;
            case 'rating':
                sortOption = { averageRating: -1 };
                break;
            case 'newest':
                sortOption = { createdAt: -1 };
                break;
            default:
                sortOption = { averageRating: -1, createdAt: -1 };
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const total = await PG.countDocuments(query);

        // Return limited info for unpaid users
        const pgs = await PG.find(query)
            .select('name address.area address.city gender pricing.doubleSharing amenities images averageRating totalRooms availableRooms distanceFromCollege location isVerified')
            .sort(sortOption)
            .skip(skip)
            .limit(parseInt(limit));

        res.json({
            pgs,
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            totalPGs: total
        });
    } catch (error) {
        console.error('Get PGs error:', error);
        res.status(500).json({ message: 'Error fetching PGs' });
    }
};

// @desc    Get PG full details (requires payment)
// @route   GET /api/pg/:id/full
const getPGFullDetails = async (req, res) => {
    try {
        const pg = await PG.findById(req.params.id)
            .populate('reviews.user', 'fullName department year');

        if (!pg) {
            return res.status(404).json({ message: 'PG not found' });
        }

        res.json(pg);
    } catch (error) {
        console.error('Get PG details error:', error);
        res.status(500).json({ message: 'Error fetching PG details' });
    }
};

// @desc    Get PG basic details (without payment - limited info)
// @route   GET /api/pg/:id/basic
const getPGBasicDetails = async (req, res) => {
    try {
        const pg = await PG.findById(req.params.id)
            .select('name address.area address.city gender pricing amenities images averageRating totalRooms availableRooms distanceFromCollege location isVerified description');

        if (!pg) {
            return res.status(404).json({ message: 'PG not found' });
        }

        res.json(pg);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching PG details' });
    }
};

// @desc    Add review to PG
// @route   POST /api/pg/:id/review
const addReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const pg = await PG.findById(req.params.id);

        if (!pg) {
            return res.status(404).json({ message: 'PG not found' });
        }

        // Check if user already reviewed
        const existingReview = pg.reviews.find(
            r => r.user.toString() === req.user._id.toString()
        );

        if (existingReview) {
            return res.status(400).json({ message: 'You have already reviewed this PG' });
        }

        pg.reviews.push({
            user: req.user._id,
            rating: parseInt(rating),
            comment
        });

        pg.calculateAverageRating();
        await pg.save();

        res.status(201).json({ message: 'Review added successfully', averageRating: pg.averageRating });
    } catch (error) {
        res.status(500).json({ message: 'Error adding review' });
    }
};

// @desc    Save/Unsave PG
// @route   POST /api/pg/:id/save
const toggleSavePG = async (req, res) => {
    try {
        const user = req.user;
        const pgId = req.params.id;

        const index = user.savedPGs.indexOf(pgId);
        if (index > -1) {
            user.savedPGs.splice(index, 1);
            await user.save();
            res.json({ message: 'PG removed from saved list', saved: false });
        } else {
            user.savedPGs.push(pgId);
            await user.save();
            res.json({ message: 'PG saved successfully', saved: true });
        }
    } catch (error) {
        res.status(500).json({ message: 'Error saving PG' });
    }
};

// @desc    Get saved PGs
// @route   GET /api/pg/saved
const getSavedPGs = async (req, res) => {
    try {
        const user = await req.user.populate('savedPGs');
        res.json(user.savedPGs);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching saved PGs' });
    }
};

// @desc    Add new PG (Admin)
// @route   POST /api/pg
const addPG = async (req, res) => {
    try {
        const pgData = {
            ...req.body,
            addedBy: req.user._id
        };

        const pg = await PG.create(pgData);
        res.status(201).json({ message: 'PG added successfully', pg });
    } catch (error) {
        console.error('Add PG error:', error);
        res.status(500).json({ message: 'Error adding PG', error: error.message });
    }
};

// @desc    Update PG (Admin)
// @route   PUT /api/pg/:id
const updatePG = async (req, res) => {
    try {
        const pg = await PG.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!pg) {
            return res.status(404).json({ message: 'PG not found' });
        }
        res.json({ message: 'PG updated successfully', pg });
    } catch (error) {
        res.status(500).json({ message: 'Error updating PG' });
    }
};

// @desc    Delete PG (Admin)
// @route   DELETE /api/pg/:id
const deletePG = async (req, res) => {
    try {
        const pg = await PG.findByIdAndDelete(req.params.id);
        if (!pg) {
            return res.status(404).json({ message: 'PG not found' });
        }
        res.json({ message: 'PG deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting PG' });
    }
};

// @desc    Get dashboard stats (Admin)
// @route   GET /api/pg/admin/stats
const getAdminStats = async (req, res) => {
    try {
        const totalPGs = await PG.countDocuments();
        const activePGs = await PG.countDocuments({ isActive: true });
        const totalUsers = await require('../models/User').countDocuments({ role: 'student' });
        const paidUsers = await require('../models/User').countDocuments({ isPaid: true, role: 'student' });
        const totalPayments = await require('../models/Payment').countDocuments({ status: 'paid' });
        const revenue = await require('../models/Payment').aggregate([
            { $match: { status: 'paid' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        res.json({
            totalPGs,
            activePGs,
            totalUsers,
            paidUsers,
            totalPayments,
            totalRevenue: revenue[0]?.total || 0
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching stats' });
    }
};

module.exports = {
    getAllPGs, getPGFullDetails, getPGBasicDetails,
    addReview, toggleSavePG, getSavedPGs,
    addPG, updatePG, deletePG, getAdminStats
};