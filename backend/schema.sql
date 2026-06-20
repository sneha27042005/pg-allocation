-- ============================================================
-- PG Finder - CET Thalassery
-- PostgreSQL Schema
-- ============================================================

-- Drop tables in reverse dependency order for clean re-runs
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS reservations CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS pg_listings CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
    id          SERIAL PRIMARY KEY,
    full_name   VARCHAR(150)    NOT NULL,
    email       VARCHAR(200)    NOT NULL UNIQUE,
    phone       VARCHAR(20)     NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    college     VARCHAR(200)    DEFAULT 'Government Engineering College Thalassery',
    department  VARCHAR(100),
    year        VARCHAR(20)     CHECK (year IN ('1st Year', '2nd Year', '3rd Year', '4th Year')),
    role        VARCHAR(20)     NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin', 'owner')),
    is_approved BOOLEAN         NOT NULL DEFAULT FALSE,  -- students/admins: TRUE; self-reg owners: FALSE until admin approves
    is_subscribed BOOLEAN       NOT NULL DEFAULT FALSE,
    subscription_expiry TIMESTAMPTZ,
    created_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================
-- PG LISTINGS
-- ============================================================
CREATE TABLE pg_listings (
    id                  SERIAL PRIMARY KEY,
    name                VARCHAR(200)    NOT NULL,
    description         TEXT,
    -- Address (flattened)
    street              VARCHAR(255),
    area                VARCHAR(100),
    city                VARCHAR(100)    DEFAULT 'Thalassery',
    district            VARCHAR(100)    DEFAULT 'Kannur',
    state               VARCHAR(100)    DEFAULT 'Kerala',
    pincode             VARCHAR(10),
    -- GPS
    latitude            NUMERIC(10, 7),
    longitude           NUMERIC(10, 7),
    -- Owner contact (gated by subscription)
    owner_name          VARCHAR(150),
    contact_number      VARCHAR(20),
    owner_email         VARCHAR(200),
    -- Pricing
    price_single        INTEGER         DEFAULT 0,
    price_double        INTEGER         DEFAULT 0,
    price_triple        INTEGER         DEFAULT 0,
    price_four          INTEGER         DEFAULT 0,
    -- Capacity
    gender              VARCHAR(10)     NOT NULL CHECK (gender IN ('male', 'female', 'unisex')),
    total_capacity      INTEGER         NOT NULL DEFAULT 0,
    vacant_space        INTEGER         NOT NULL DEFAULT 0,
    monthly_fees        INTEGER         GENERATED ALWAYS AS (LEAST(
                            NULLIF(price_single, 0),
                            NULLIF(price_double, 0),
                            NULLIF(price_triple, 0),
                            NULLIF(price_four, 0)
                        )) STORED,
    distance            VARCHAR(50),
    distance_meters     INTEGER         DEFAULT 99999,
    -- Amenities stored as text array
    amenities           TEXT[]          DEFAULT '{}',
    rules               TEXT[]          DEFAULT '{}',
    -- Images (URLs)
    images              TEXT[]          DEFAULT '{}',
    -- Nearby places (JSON array)
    nearby_places       JSONB           DEFAULT '[]',
    -- Metadata
    average_rating      NUMERIC(3,1)    DEFAULT 0,
    total_reviews       INTEGER         DEFAULT 0,
    is_verified         BOOLEAN         DEFAULT FALSE,
    is_active           BOOLEAN         DEFAULT TRUE,
    added_by            INTEGER         REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pg_gender       ON pg_listings(gender);
CREATE INDEX idx_pg_active        ON pg_listings(is_active);
CREATE INDEX idx_pg_rating        ON pg_listings(average_rating DESC);
CREATE INDEX idx_pg_distance      ON pg_listings(distance_meters);
CREATE INDEX idx_pg_amenities     ON pg_listings USING GIN(amenities);

-- Full-text search index
CREATE INDEX idx_pg_fts ON pg_listings USING GIN (
    to_tsvector('english', coalesce(name, '') || ' ' || coalesce(area, '') || ' ' || coalesce(description, ''))
);

-- ============================================================
-- RESERVATIONS
-- ============================================================
CREATE TABLE reservations (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pg_id       INTEGER NOT NULL REFERENCES pg_listings(id) ON DELETE CASCADE,
    status      VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, pg_id)
);

CREATE INDEX idx_reservations_user ON reservations(user_id);
CREATE INDEX idx_reservations_pg   ON reservations(pg_id);

-- ============================================================
-- SUBSCRIPTIONS (payment records)
-- ============================================================
CREATE TABLE subscriptions (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount      NUMERIC(10,2) NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'simulated')),
    order_id    VARCHAR(100),
    payment_id  VARCHAR(100),
    method      VARCHAR(50)  DEFAULT 'razorpay',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);

-- ============================================================
-- REVIEWS
-- ============================================================
CREATE TABLE reviews (
    id          SERIAL PRIMARY KEY,
    pg_id       INTEGER NOT NULL REFERENCES pg_listings(id) ON DELETE CASCADE,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(pg_id, user_id)   -- one review per user per PG
);

CREATE INDEX idx_reviews_pg   ON reviews(pg_id);
CREATE INDEX idx_reviews_user ON reviews(user_id);

-- ============================================================
-- Helper: update pg average_rating after review insert/delete
-- ============================================================
CREATE OR REPLACE FUNCTION update_pg_rating()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE pg_listings
    SET
        average_rating = (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE pg_id = COALESCE(NEW.pg_id, OLD.pg_id)),
        total_reviews  = (SELECT COUNT(*) FROM reviews WHERE pg_id = COALESCE(NEW.pg_id, OLD.pg_id))
    WHERE id = COALESCE(NEW.pg_id, OLD.pg_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_pg_rating
AFTER INSERT OR UPDATE OR DELETE ON reviews
FOR EACH ROW EXECUTE FUNCTION update_pg_rating();

-- ============================================================
-- Helper: auto-update updated_at timestamps
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at    BEFORE UPDATE ON users         FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_pg_updated_at       BEFORE UPDATE ON pg_listings   FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_res_updated_at      BEFORE UPDATE ON reservations  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
