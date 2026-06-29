const { Pool } = require('pg');

const pool = new Pool(
    process.env.DATABASE_URL
        ? {
              connectionString: process.env.DATABASE_URL,
              ssl: { rejectUnauthorized: false }, // Common requirement for managed cloud DBs
          }
        : {
              user: process.env.DB_USER,
              host: process.env.DB_HOST,
              database: process.env.DB_NAME,
              password: process.env.DB_PASSWORD,
              port: parseInt(process.env.DB_PORT) || 5432,
          }
);

pool.on('error', (err) => {
    console.error('❌ Unexpected PostgreSQL pool error:', err);
});

const connectDB = async () => {
    try {
        const client = await pool.connect();
        console.log(`✅ PostgreSQL Connected: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);
        client.release();
    } catch (error) {
        console.error(`❌ PostgreSQL Connection Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = { pool, connectDB };