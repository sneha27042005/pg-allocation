# CET Thalassery PG Finder

A comprehensive platform designed specifically for students of the College of Engineering Thalassery (CET) to easily find, compare, and reserve verified PG accommodations.

## Features

- **Multi-Role Portals:** Dedicated dashboards for Students, PG Owners, and Platform Administrators.
- **Data Protection & Subscriptions:** Contact information and exact PG names are masked for free users. Students can unlock full access via a subscription.
- **PG Management:** Owners can list their properties, update pricing, availability, and upload multiple images or PDF documents to showcase their PGs.
- **Admin Controls:** Administrators can verify PG listings, monitor platform statistics, and oversee user activity.
- **Responsive Premium UI:** A modern, aesthetic interface built with Vanilla HTML, CSS, and JavaScript.

## Tech Stack

- **Frontend:** Vanilla HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **Authentication:** JWT (JSON Web Tokens)
- **File Uploads:** Multer (for images and PDFs)

## Prerequisites

- Node.js (v16 or higher recommended)
- PostgreSQL

## Local Setup Instructions

### 1. Database Setup
1. Create a local PostgreSQL database named `pg_allocation`.
2. Open your terminal in the `backend` directory.
3. Apply the database schema and seed data by running:
   ```bash
   node setup-db.js
   node seed.js
   ```

### 2. Backend Configuration
1. Navigate to the `backend` directory.
2. Install the required dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` directory with the following variables:
   ```env
   PORT=5000
   DB_USER=postgres
   DB_HOST=localhost
   DB_NAME=pg_allocation
   DB_PASSWORD=your_postgres_password
   DB_PORT=5432
   JWT_SECRET=your_super_secret_jwt_key
   SUBSCRIPTION_FEE=199
   FRONTEND_URL=http://localhost:5000
   ```

### 3. Running the Application
1. Inside the `backend` directory, start the server:
   ```bash
   npm run dev
   ```
2. The frontend is served statically by the Express backend. Open your browser and navigate to:
   ```
   http://localhost:5000
   ```

## Demo Accounts

You can explore the different roles using the built-in demo accounts on the login pages. Simply click the demo account badges to auto-fill the credentials.

- **Admin Portal:** `/admin-login.html`
- **Owner Portal:** `/owner-login.html`
- **Student Portal:** `/login.html`
