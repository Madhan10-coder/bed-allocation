# Smart Bed Allocation System (HealthAI)

A full-stack web application designed for healthcare facilities to intelligently manage, track, and allocate beds using a modern, glassmorphic UI.

## Features
- **Secure Admin Portal:** JWT-based authentication for facility administrators.
- **Real-time Dashboard:** Visual bed map with live status updates (Available, Reserved, Occupied).
- **Bed Management & Discharge:** Direct capabilities to override bed status or discharge admitted patients.
- **AI/ML Insights Banner:** Dynamic capacity warnings when ICU or General Wards exceed 80% occupancy.
- **Patient Directory:** A dedicated log of currently admitted patients and their admission times. 

## Technology Stack
- **Frontend:** HTML5, CSS3 (Vanilla + CSS Variables), JavaScript (Vanilla, Fetch API).
- **Backend:** Node.js, Express.
- **Database:** MySQL.
- **Security:** bcryptjs (password hashing), jsonwebtoken (JWT API protection).

## Setup Instructions

### 1. Prerequisites
- [Node.js](https://nodejs.org/) installed on your machine.
- [MySQL Server](https://dev.mysql.com/downloads/mysql/) running locally.

### 2. Installation
Clone the repository and install the backend dependencies:
```bash
git clone <your-repo-url>
cd bed-allocation
npm install
```

### 3. Environment Variables
Create a `.env` file in the root directory and add your MySQL database credentials:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=smart_bed_allocation
PORT=3000
JWT_SECRET=your_super_secret_jwt_key_123
```

### 4. Database Setup
Run the initialization script to automatically create the database schema, insert the initial 24 beds, and generate the default admin accounts.
```bash
node init-db.js
```

### 5. Running the Application
Start the Node.js Express server:
```bash
node server.js
```
The server will start on `http://localhost:3000`. 
Open your browser and navigate to `http://localhost:3000` to view the application.

## Default Credentials
After running `init-db.js`, the following admin accounts are seeded for initial testing:

**Admin 1:**
- **Username:** `admin`
- **Password:** `admin123`

**Admin 2:**
- **Username:** `madhandhanam10@gmail.com`
- **Password:** `admin123`
