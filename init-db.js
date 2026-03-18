const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const dbSettings = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
};

async function initDB() {
    try {
        const connection = await mysql.createConnection(dbSettings);
        
        console.log("Creating database...");
        await connection.query("CREATE DATABASE IF NOT EXISTS smart_bed_allocation;");
        await connection.query("USE smart_bed_allocation;");
        
        console.log("Creating tables...");
        await connection.query(`
            CREATE TABLE IF NOT EXISTS beds (
                id VARCHAR(10) PRIMARY KEY,
                ward VARCHAR(20) NOT NULL,
                status ENUM('Available', 'Reserved', 'Occupied') DEFAULT 'Available',
                patient_name VARCHAR(100),
                allocation_time VARCHAR(20)
            );
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role ENUM('admin', 'user') DEFAULT 'user'
            );
        `);

        console.log("Emptying tables if exists just for clean start or initializing...");
        const [rows] = await connection.query("SELECT COUNT(*) AS count FROM beds");
        if (rows[0].count === 0) {
            console.log("Inserting initial mock beds...");
            await connection.query(`
                INSERT IGNORE INTO beds (id, ward, status) VALUES 
                ('B-001', 'General', 'Available'), ('B-002', 'General', 'Available'), ('B-003', 'ICU', 'Available'), ('B-004', 'Emergency', 'Available'),
                ('B-005', 'General', 'Available'), ('B-006', 'General', 'Available'), ('B-007', 'ICU', 'Available'), ('B-008', 'Emergency', 'Available'),
                ('B-009', 'General', 'Available'), ('B-010', 'General', 'Available'), ('B-011', 'ICU', 'Available'), ('B-012', 'Emergency', 'Available'),
                ('B-013', 'General', 'Available'), ('B-014', 'General', 'Available'), ('B-015', 'ICU', 'Available'), ('B-016', 'Emergency', 'Available'),
                ('B-017', 'General', 'Available'), ('B-018', 'General', 'Available'), ('B-019', 'ICU', 'Available'), ('B-020', 'Emergency', 'Available'),
                ('B-021', 'General', 'Available'), ('B-022', 'General', 'Available'), ('B-023', 'ICU', 'Available'), ('B-024', 'Emergency', 'Available');
            `);
        }

            console.log("Creating default admin users...");
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await connection.query(
                "INSERT IGNORE INTO users (username, password, role) VALUES (?, ?, ?), (?, ?, ?)",
                ['admin', hashedPassword, 'admin', 'madhandhanam10@gmail.com', hashedPassword, 'admin']
            );

        console.log("Database initialized successfully!");
        connection.end();
    } catch(err) {
        console.error("Failed to initialize database:", err);
    }
}

initDB();
