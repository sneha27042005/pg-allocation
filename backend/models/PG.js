const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    comment: {
        type: String,
        trim: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const pgSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'PG name is required'],
        trim: true
    },
    description: {
        type: String,
        required: [true, 'Description is required']
    },
    address: {
        street: { type: String, required: true },
        area: { type: String, required: true },
        city: { type: String, default: 'Thalassery' },
        district: { type: String, default: 'Kannur' },
        state: { type: String, default: 'Kerala' },
        pincode: { type: String, required: true }
    },
    location: {
        latitude: {
            type: Number,
            required: [true, 'Latitude is required']
        },
        longitude: {
            type: Number,
            required: [true, 'Longitude is required']
        }
    },
    owner: {
        name: { type: String, required: true },
        phone: { type: String, required: true },
        email: { type: String }
    },
    pricing: {
        singleRoom: { type: Number, default: 0 },
        doubleSharing: { type: Number, default: 0 },
        tripleSharing: { type: Number, default: 0 },
        fourSharing: { type: Number, default: 0 }
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'unisex'],
        required: true
    },
    totalRooms: {
        type: Number,
        required: true
    },
    availableRooms: {
        type: Number,
        required: true
    },
    amenities: [{
        type: String,
        enum: [
            'WiFi', 'AC', 'Parking', 'Laundry', 'Food',
            'Hot Water', 'TV', 'Gym', 'Power Backup',
            'Security', 'CCTV', 'Cleaning', 'Fridge',
            'Washing Machine', 'Study Room', 'Attached Bathroom'
        ]
    }],
    rules: [{
        type: String
    }],
    images: [{
        type: String
    }],
    nearbyPlaces: [{
        name: String,
        distance: String,
        type: {
            type: String,
            enum: ['college', 'hospital', 'bus_stop', 'railway', 'market', 'restaurant', 'atm']
        }
    }],
    distanceFromCollege: {
        type: String,
        required: true
    },
    reviews: [reviewSchema],
    averageRating: {
        type: Number,
        default: 0
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    isActive: {
        type: Boolean,
        default: true
    },
    addedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

// Calculate average rating
pgSchema.methods.calculateAverageRating = function() {
    if (this.reviews.length === 0) {
        this.averageRating = 0;
    } else {
        const sum = this.reviews.reduce((acc, review) => acc + review.rating, 0);
        this.averageRating = Math.round((sum / this.reviews.length) * 10) / 10;
    }
    return this.averageRating;
};

// Text search index
pgSchema.index({ name: 'text', 'address.area': 'text', description: 'text' });

module.exports = mongoose.model('PG', pgSchema);