-- ============================================================
-- Migration: Add is_approved column to users table
-- Run: psql -U postgres -d pg_allocation -f migrate_add_is_approved.sql
-- ============================================================

-- Add is_approved column if it doesn't already exist
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS is_approved BOOLEAN NOT NULL DEFAULT FALSE;

-- Students are automatically approved (they just need payment, not admin approval)
UPDATE users
    SET is_approved = TRUE
    WHERE role IN ('student', 'admin');

-- Owners added by admin are pre-approved; self-registered owners default to FALSE
-- (no action needed for existing owners — they're already FALSE by default)

-- Verify
SELECT id, full_name, email, role, is_approved
FROM users
ORDER BY role, id;
