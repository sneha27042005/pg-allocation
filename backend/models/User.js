const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: [true, 'Full name is required'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: [true, 'Phone number is required'],
        trim: true
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: 6
    },
    college: {
        type: String,
        default: 'Government Engineering College Thalassery'
    },
    department: {
        type: String,
        trim: true
    },
    year: {
        type: String,
        enum: ['1st Year', '2nd Year', '3rd Year', '4th Year'],
        default: '1st Year'
    },
    role: {
        type: String,
        enum: ['student', 'admin', 'pg_owner'],
        default: 'student'
    },
    isPaid: {
        type: Boolean,
        default: false
    },
    paymentId: {
        type: String,
        default: null
    },
    paymentDate: {
        type: Date,
        default: null
    },
    subscriptionExpiry: {
        type: Date,
        default: null
    },
    profileImage: {
        type: String,
        default: 'default-avatar.png'
    },
    savedPGs: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PG'
    }]
}, {
    timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Check if subscription is active
userSchema.methods.isSubscriptionActive = function() {
    if (!this.isPaid || !this.subscriptionExpiry) return false;
    return new Date() < this.subscriptionExpiry;
};

module.exports = mongoose.model('User', userSchema);