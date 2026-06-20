/**
 * seed.js — Populate local PostgreSQL with demo users and PG listings.
 * Run:  node seed.js
 *
 * Prerequisites:
 *   1. PostgreSQL running locally
 *   2. Database created:  createdb pg_allocation
 *   3. Schema applied:    psql -d pg_allocation -f schema.sql
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool, connectDB } = require('./config/db');

const SALT = 12;

async function seed() {
    await connectDB();
    console.log('🌱 Starting seed...');

    // ── Clear existing data ─────────────────────────────────
    await pool.query('DELETE FROM reviews');
    await pool.query('DELETE FROM subscriptions');
    await pool.query('DELETE FROM reservations');
    await pool.query('DELETE FROM pg_listings');
    await pool.query('DELETE FROM users');
    // Reset sequences
    await pool.query("SELECT setval('users_id_seq', 1, false)");
    await pool.query("SELECT setval('pg_listings_id_seq', 1, false)");
    console.log('🗑️  Cleared existing data');

    // ── Users ────────────────────────────────────────────────
    const adminHash   = await bcrypt.hash('admin123',   SALT);
    const studentHash = await bcrypt.hash('student123', SALT);
    const paidHash    = await bcrypt.hash('paid123',    SALT);

    const adminExpiry   = new Date('2030-12-31');
    const studentExpiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    const { rows: userRows } = await pool.query(
        `INSERT INTO users
           (full_name, email, phone, password_hash, role, is_approved, is_subscribed, subscription_expiry, department, year)
         VALUES
           ('Admin User',       'admin@pgfinder.com',   '9876543210', $1, 'admin',   TRUE,  TRUE,  $4, NULL,             NULL),
           ('Test Student',     'student@test.com',     '9876543211', $2, 'student', TRUE,  FALSE, NULL, 'Computer Science', '1st Year'),
           ('Paid Student',     'paid@test.com',        '9876543212', $3, 'student', TRUE,  TRUE,  $5, 'Electronics',     '2nd Year')
         RETURNING id, full_name, email, role`,
        [adminHash, studentHash, paidHash, adminExpiry, studentExpiry]
    );
    const adminId = userRows[0].id;
    console.log('👤 Users created:', userRows.map(u => u.email).join(', '));

    // ── PG Listings ──────────────────────────────────────────
    const pgs = [
        {
            name: 'Green Valley PG',
            description: 'A comfortable and affordable PG near Engineering College Thalassery. Well-maintained rooms with all basic amenities. Ideal for engineering students looking for a peaceful study environment.',
            street: 'Near Engineering College Gate', area: 'Palayad', pincode: '670107',
            latitude: 11.7480, longitude: 75.4890,
            owner_name: 'Rajesh Kumar', contact_number: '9847123456', owner_email: 'rajesh@example.com',
            price_single: 6000, price_double: 4000, price_triple: 3000, price_four: 2500,
            gender: 'male', total_capacity: 20, vacant_space: 8,
            distance: '200m', distance_meters: 200,
            amenities: ['WiFi', 'Food', 'Hot Water', 'Parking', 'Power Backup', 'Washing Machine'],
            rules: ['No smoking', 'Gate closes at 10 PM', 'No loud music after 9 PM', 'Visitors allowed till 7 PM'],
            images: [
                'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800',
                'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
            ],
            nearby_places: [
                { name: 'Govt. Engineering College', distance: '200m', type: 'college' },
                { name: 'Thalassery Bus Stand', distance: '3km', type: 'bus_stop' },
                { name: 'Co-operative Hospital', distance: '2km', type: 'hospital' },
            ],
            average_rating: 4.2, is_verified: true,
        },
        {
            name: 'Sree Lakshmi Ladies PG',
            description: 'Premium ladies PG with excellent security and home-like atmosphere. Spacious rooms with attached bathrooms. Homely Kerala food provided.',
            street: 'MG Road, Near Thalassery Court', area: 'Thalassery Town', pincode: '670101',
            latitude: 11.7510, longitude: 75.4920,
            owner_name: 'Lakshmi Devi', contact_number: '9847234567', owner_email: 'lakshmi@example.com',
            price_single: 7000, price_double: 4500, price_triple: 3500, price_four: 0,
            gender: 'female', total_capacity: 15, vacant_space: 5,
            distance: '2.5km', distance_meters: 2500,
            amenities: ['WiFi', 'Food', 'Hot Water', 'AC', 'CCTV', 'Security', 'Washing Machine', 'Attached Bathroom'],
            rules: ['Gate closes at 9:30 PM', 'No male visitors', 'Maintain cleanliness', 'ID proof mandatory'],
            images: [
                'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800',
                'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800',
            ],
            nearby_places: [
                { name: 'Govt. Engineering College', distance: '2.5km', type: 'college' },
                { name: 'Thalassery Railway Station', distance: '1km', type: 'railway' },
                { name: 'SBI ATM', distance: '100m', type: 'atm' },
            ],
            average_rating: 4.5, is_verified: true,
        },
        {
            name: "Student's Paradise PG",
            description: 'Budget-friendly PG designed specifically for engineering students. Study-friendly environment with a dedicated study room. Good food and friendly atmosphere.',
            street: 'College Road', area: 'Eranholi', pincode: '670107',
            latitude: 11.7465, longitude: 75.4875,
            owner_name: 'Mohammed Ali', contact_number: '9847345678', owner_email: 'ali@example.com',
            price_single: 5000, price_double: 3500, price_triple: 2800, price_four: 2200,
            gender: 'male', total_capacity: 25, vacant_space: 12,
            distance: '500m', distance_meters: 500,
            amenities: ['WiFi', 'Food', 'Hot Water', 'Study Room', 'Parking', 'Power Backup', 'TV'],
            rules: ['No alcohol', 'Study hours 7–9 PM', 'Keep rooms clean', 'Laundry on weekends'],
            images: [
                'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800',
                'https://images.unsplash.com/photo-1486304873000-235643847519?w=800',
            ],
            nearby_places: [
                { name: 'Govt. Engineering College', distance: '500m', type: 'college' },
                { name: 'Local Market', distance: '1km', type: 'market' },
                { name: 'Restaurant Zone', distance: '800m', type: 'restaurant' },
            ],
            average_rating: 3.8, is_verified: true,
        },
        {
            name: 'Royal Residency PG',
            description: 'Premium PG accommodation with AC rooms and modern facilities. Perfect for students who prefer comfort. Well-furnished rooms including gym access.',
            street: 'NH 66, Mahe Road', area: 'Mahe Junction', pincode: '670102',
            latitude: 11.7530, longitude: 75.4950,
            owner_name: 'Suresh Nair', contact_number: '9847456789', owner_email: 'suresh@example.com',
            price_single: 8500, price_double: 5500, price_triple: 4000, price_four: 3500,
            gender: 'unisex', total_capacity: 30, vacant_space: 10,
            distance: '4km', distance_meters: 4000,
            amenities: ['WiFi', 'Food', 'Hot Water', 'AC', 'Gym', 'Parking', 'CCTV', 'Security', 'Fridge', 'Laundry', 'Power Backup', 'Attached Bathroom'],
            rules: ['Separate floors for boys and girls', 'No smoking inside', 'Gym timing 6–8 AM & 5–7 PM'],
            images: [
                'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800',
                'https://images.unsplash.com/photo-1586105251261-72a756497a11?w=800',
            ],
            nearby_places: [
                { name: 'Govt. Engineering College', distance: '4km', type: 'college' },
                { name: 'Thalassery Bus Stand', distance: '500m', type: 'bus_stop' },
                { name: 'District Hospital', distance: '1.5km', type: 'hospital' },
                { name: 'HDFC ATM', distance: '200m', type: 'atm' },
            ],
            average_rating: 4.7, is_verified: true,
        },
        {
            name: 'Malabar Home Stay PG',
            description: 'Homely PG with authentic Kerala food. Run by a retired teacher couple. Very safe and clean environment. Close to the college with bus connectivity.',
            street: 'Temple Road', area: 'Kodiyeri', pincode: '670104',
            latitude: 11.7495, longitude: 75.4860,
            owner_name: 'Gopalan Master', contact_number: '9847567890', owner_email: 'gopalan@example.com',
            price_single: 5500, price_double: 3800, price_triple: 3000, price_four: 2500,
            gender: 'male', total_capacity: 10, vacant_space: 3,
            distance: '1.5km', distance_meters: 1500,
            amenities: ['WiFi', 'Food', 'Hot Water', 'Cleaning', 'Power Backup'],
            rules: ['Veg and Non-veg food available', 'Study-friendly environment', 'No late night entry after 10:30 PM'],
            images: [
                'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800',
            ],
            nearby_places: [
                { name: 'Govt. Engineering College', distance: '1.5km', type: 'college' },
                { name: 'Kodiyeri Bus Stop', distance: '300m', type: 'bus_stop' },
            ],
            average_rating: 4.0, is_verified: true,
        },
        {
            name: 'New Horizon Girls PG',
            description: 'Safe and secure PG exclusively for girl students. 24/7 security with CCTV surveillance. Warden available round the clock. Nutritious meals three times a day.',
            street: 'Court Road', area: 'Thalassery Central', pincode: '670101',
            latitude: 11.7505, longitude: 75.4935,
            owner_name: 'Priya Menon', contact_number: '9847678901', owner_email: 'priya@example.com',
            price_single: 7500, price_double: 5000, price_triple: 4000, price_four: 0,
            gender: 'female', total_capacity: 18, vacant_space: 6,
            distance: '3km', distance_meters: 3000,
            amenities: ['WiFi', 'Food', 'Hot Water', 'AC', 'CCTV', 'Security', 'Washing Machine', 'Attached Bathroom', 'Study Room', 'TV'],
            rules: ['Strictly no male visitors', 'Gate closes at 9 PM', 'Warden permission for outings'],
            images: [
                'https://images.unsplash.com/photo-1573599852326-2d4da0bbe613?w=800',
                'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?w=800',
            ],
            nearby_places: [
                { name: 'Govt. Engineering College', distance: '3km', type: 'college' },
                { name: 'Thalassery Railway Station', distance: '800m', type: 'railway' },
                { name: 'Thalassery Co-op Hospital', distance: '500m', type: 'hospital' },
            ],
            average_rating: 4.6, is_verified: true,
        },
        {
            name: 'Tech Park PG',
            description: 'Modern PG with high-speed internet perfect for tech-savvy students. Each room has a study desk. Common area with projector for group studies.',
            street: 'Bypass Road', area: 'Pappinisseri', pincode: '670561',
            latitude: 11.7550, longitude: 75.5000,
            owner_name: 'Arun Krishnan', contact_number: '9847789012', owner_email: 'arun@example.com',
            price_single: 6500, price_double: 4200, price_triple: 3200, price_four: 2800,
            gender: 'male', total_capacity: 22, vacant_space: 9,
            distance: '5km', distance_meters: 5000,
            amenities: ['WiFi', 'Food', 'Hot Water', 'Study Room', 'Parking', 'Power Backup', 'Laundry', 'TV', 'Fridge'],
            rules: ['High-speed WiFi for academic use', 'Generator backup available', 'No damage to property'],
            images: [
                'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=800',
                'https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=800',
            ],
            nearby_places: [
                { name: 'Govt. Engineering College', distance: '5km', type: 'college' },
                { name: 'Pappinisseri Bus Stop', distance: '200m', type: 'bus_stop' },
                { name: 'Food Court', distance: '500m', type: 'restaurant' },
            ],
            average_rating: 3.5, is_verified: false,
        },
        {
            name: 'Campus View PG',
            description: 'The closest PG to Engineering College Thalassery. Just 100 metres from the campus gate. Basic but clean accommodation at affordable prices.',
            street: 'College Campus Road', area: 'Palayad', pincode: '670107',
            latitude: 11.7475, longitude: 75.4885,
            owner_name: 'Sudheer Mohan', contact_number: '9847890123', owner_email: 'sudheer@example.com',
            price_single: 4500, price_double: 3000, price_triple: 2500, price_four: 2000,
            gender: 'male', total_capacity: 15, vacant_space: 2,
            distance: '100m', distance_meters: 100,
            amenities: ['WiFi', 'Hot Water', 'Parking', 'Power Backup'],
            rules: ['Self-cooking allowed', 'Maintain silence during study hours', 'Weekly room inspection'],
            images: [
                'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800',
                'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?w=800',
            ],
            nearby_places: [
                { name: 'Govt. Engineering College', distance: '100m', type: 'college' },
                { name: 'College Canteen', distance: '150m', type: 'restaurant' },
            ],
            average_rating: 3.9, is_verified: true,
        },
    ];

    for (const pg of pgs) {
        await pool.query(
            `INSERT INTO pg_listings
             (name, description, street, area, city, district, state, pincode,
              latitude, longitude,
              owner_name, contact_number, owner_email,
              price_single, price_double, price_triple, price_four,
              gender, total_capacity, vacant_space,
              distance, distance_meters,
              amenities, rules, images, nearby_places,
              average_rating, is_verified, added_by)
             VALUES ($1,$2,$3,$4,'Thalassery','Kannur','Kerala',$5,
                     $6,$7,$8,$9,$10,$11,$12,$13,$14,
                     $15,$16,$17,$18,$19,
                     $20,$21,$22,$23,$24,$25,$26)`,
            [
                pg.name, pg.description, pg.street, pg.area, pg.pincode,
                pg.latitude, pg.longitude,
                pg.owner_name, pg.contact_number, pg.owner_email,
                pg.price_single, pg.price_double, pg.price_triple, pg.price_four,
                pg.gender, pg.total_capacity, pg.vacant_space,
                pg.distance, pg.distance_meters,
                pg.amenities, pg.rules, pg.images, JSON.stringify(pg.nearby_places),
                pg.average_rating, pg.is_verified, adminId,
            ]
        );
    }

    console.log(`🏠 ${pgs.length} PG listings seeded`);

    console.log(`
    ✅ Seed complete!

    📧 Admin Login:
       Email:    admin@pgfinder.com
       Password: admin123

    📧 Student Login (no subscription):
       Email:    student@test.com
       Password: student123

    📧 Student Login (subscribed):
       Email:    paid@test.com
       Password: paid123
    `);

    await pool.end();
    process.exit(0);
}

seed().catch(err => {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
});