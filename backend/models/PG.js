/**
 * PG model helpers — PostgreSQL
 */
const { pool } = require('../config/db');

/** Columns returned for public (unauthenticated/unpaid) listing */
const PUBLIC_COLS = `
    id, name, area, city, gender,
    price_double, price_single, price_triple, price_four,
    amenities, images, average_rating, total_reviews,
    total_capacity, vacant_space, distance, distance_meters,
    is_verified, is_active
`;

/** Columns returned for full detail (paid subscriber) — includes contact */
const FULL_COLS = `
    id, name, description,
    street, area, city, district, state, pincode,
    latitude, longitude,
    owner_name, contact_number, owner_email,
    price_single, price_double, price_triple, price_four,
    gender, total_capacity, vacant_space, distance, distance_meters,
    amenities, rules, images, nearby_places,
    average_rating, total_reviews, is_verified, is_active,
    added_by, created_at
`;

/** Map a DB row to the shape used by pg-details.html (full view) */
function rowToPGFull(row, reviews = []) {
    if (!row) return null;
    return {
        _id: row.id,
        id: row.id,
        name: row.name,
        description: row.description,
        address: {
            street: row.street,
            area: row.area,
            city: row.city,
            district: row.district,
            state: row.state,
            pincode: row.pincode,
        },
        location: {
            latitude: parseFloat(row.latitude),
            longitude: parseFloat(row.longitude),
        },
        owner: {
            name: row.owner_name,
            phone: row.contact_number,
            email: row.owner_email,
        },
        pricing: {
            singleRoom: row.price_single,
            doubleSharing: row.price_double,
            tripleSharing: row.price_triple,
            fourSharing: row.price_four,
        },
        gender: row.gender,
        totalRooms: row.total_capacity,
        availableRooms: row.vacant_space,
        distanceFromCollege: row.distance,
        amenities: row.amenities || [],
        rules: row.rules || [],
        images: row.images || [],
        nearbyPlaces: row.nearby_places || [],
        averageRating: parseFloat(row.average_rating) || 0,
        isVerified: row.is_verified,
        reviews: reviews,
    };
}

/** Map a DB row to the shape used by dashboard.html (card view) */
function rowToPGCard(row) {
    if (!row) return null;
    return {
        _id: row.id,
        id: row.id,
        name: row.name,
        address: { area: row.area, city: row.city },
        gender: row.gender,
        pricing: { doubleSharing: row.price_double },
        amenities: row.amenities || [],
        images: row.images || [],
        averageRating: parseFloat(row.average_rating) || 0,
        totalRooms: row.total_capacity,
        availableRooms: row.vacant_space,
        distanceFromCollege: row.distance,
        isVerified: row.is_verified,
    };
}

/** Map a DB row to basic (paywall) detail */
function rowToPGBasic(row) {
    if (!row) return null;
    return {
        _id: row.id,
        id: row.id,
        name: row.name,
        description: row.description,
        address: { area: row.area, city: row.city },
        gender: row.gender,
        pricing: {
            singleRoom: row.price_single,
            doubleSharing: row.price_double,
            tripleSharing: row.price_triple,
            fourSharing: row.price_four,
        },
        amenities: row.amenities || [],
        images: row.images || [],
        averageRating: parseFloat(row.average_rating) || 0,
        totalRooms: row.total_capacity,
        availableRooms: row.vacant_space,
        distanceFromCollege: row.distance,
        isVerified: row.is_verified,
        // Explicitly omit owner/contact/location/rules
    };
}

const PG = {
    PUBLIC_COLS,
    FULL_COLS,
    rowToPGFull,
    rowToPGCard,
    rowToPGBasic,

    async count(where = 'WHERE is_active = TRUE', params = []) {
        const { rows } = await pool.query(
            `SELECT COUNT(*)::int AS total FROM pg_listings ${where}`,
            params
        );
        return rows[0].total;
    },
};

module.exports = PG;