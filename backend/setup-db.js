#!/usr/bin/env node
/**
 * setup-db.js — Interactive PostgreSQL setup helper
 * Run:  node setup-db.js
 *
 * This script will:
 *   1. Create the pg_allocation database (if it doesn't exist)
 *   2. Apply schema.sql
 *   3. Run the seed data
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const {
    DB_USER = 'postgres',
    DB_HOST = 'localhost',
    DB_NAME = 'pg_allocation',
    DB_PASSWORD = '',
    DB_PORT = '5432',
} = process.env;

const env = {
    ...process.env,
    PGPASSWORD: DB_PASSWORD,
    PGUSER: DB_USER,
    PGHOST: DB_HOST,
    PGPORT: DB_PORT,
};

function run(cmd, opts = {}) {
    console.log(`\n▶ ${cmd}`);
    try {
        const out = execSync(cmd, { env, stdio: 'pipe', encoding: 'utf8', ...opts });
        if (out) console.log(out);
        return out;
    } catch (err) {
        const msg = err.stderr || err.stdout || err.message;
        return { error: msg };
    }
}

async function main() {
    console.log('\n🚀 PG Finder — Database Setup\n' + '='.repeat(40));

    // Step 1: Create database (ignore error if already exists)
    console.log('\n📦 Step 1: Creating database...');
    const createResult = run(`psql -U ${DB_USER} -h ${DB_HOST} -p ${DB_PORT} -c "CREATE DATABASE ${DB_NAME};" postgres`);
    if (createResult?.error) {
        if (createResult.error.includes('already exists')) {
            console.log(`ℹ️  Database '${DB_NAME}' already exists — continuing.`);
        } else {
            console.error('❌ Could not create database:', createResult.error);
            console.error('\n💡 Tip: Make sure PostgreSQL is running and DB_PASSWORD in .env is correct.');
            process.exit(1);
        }
    } else {
        console.log(`✅ Database '${DB_NAME}' created.`);
    }

    // Step 2: Apply schema
    console.log('\n📐 Step 2: Applying schema...');
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
        console.error('❌ schema.sql not found!');
        process.exit(1);
    }
    const schemaResult = run(`psql -U ${DB_USER} -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -f "${schemaPath}"`);
    if (schemaResult?.error && !schemaResult.error.includes('NOTICE')) {
        console.error('❌ Schema application error:', schemaResult.error);
        process.exit(1);
    }
    console.log('✅ Schema applied successfully.');

    // Step 3: Seed data
    console.log('\n🌱 Step 3: Seeding demo data...');
    try {
        // Run seed.js as a child process
        const { execFileSync } = require('child_process');
        execFileSync(process.execPath, [path.join(__dirname, 'seed.js')], {
            env,
            stdio: 'inherit',
        });
    } catch (err) {
        console.error('❌ Seed failed:', err.message);
        process.exit(1);
    }

    console.log('\n' + '='.repeat(40));
    console.log('✅ Database setup complete!');
    console.log('\nStart the server:  npm run dev');
    console.log('Open browser:      http://localhost:5000\n');
}

main().catch(err => {
    console.error('Setup failed:', err.message);
    process.exit(1);
});
