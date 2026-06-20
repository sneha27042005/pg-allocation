const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { connectDB } = require('./config/db');
const authRoutes      = require('./routes/authRoutes');
const pgRoutes        = require('./routes/pgRoutes');
const paymentRoutes   = require('./routes/paymentRoutes');
const adminRoutes     = require('./routes/adminRoutes');
const ownerAuthRoutes = require('./routes/ownerAuthRoutes');
const ownerRoutes     = require('./routes/ownerRoutes');

const app = express();

// ── Middleware ───────────────────────────────────────────────
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve static frontend and uploads ──────────────────────────
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── API Routes ───────────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/pg',         pgRoutes);
app.use('/api/payment',    paymentRoutes);
app.use('/api/admin',      adminRoutes);
app.use('/api/auth/owner', ownerAuthRoutes);
app.use('/api/owner',      ownerRoutes);

// ── Health check ─────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', db: 'postgresql' }));

// ── Serve frontend for all non-API routes ────────────────────
app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
        res.sendFile(path.join(__dirname, '../frontend/index.html'));
    }
});

// ── Start server ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`
    ╔══════════════════════════════════════════════╗
    ║     PG Finder — CET Thalassery               ║
    ║     Server running on port ${PORT}              ║
    ║     http://localhost:${PORT}                    ║
    ║     Database: PostgreSQL (local)             ║
    ╚══════════════════════════════════════════════╝
        `);
    });
}).catch(err => {
    console.error('Failed to connect to PostgreSQL:', err.message);
    process.exit(1);
});