const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_123';

// Fix for Chrome Private Network Access (PNA) when fetching from file:// to localhost
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Private-Network', 'true');
    next();
});

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// MySQL Connection Pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Authentication Middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (token == null) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}

// API Routes

// POST /api/login - Admin Login
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = rows[0];
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate Token
        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, username: user.username, role: user.role });

    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/beds - Fetch all beds (Protected)
app.get('/api/beds', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM beds ORDER BY id');
        // Transform the db rows to match frontend structure
        const formattedBeds = rows.map(row => {
            let patient = null;
            if (row.patient_name || row.allocation_time) {
                patient = { name: row.patient_name, time: row.allocation_time };
            }
            return {
                id: row.id,
                ward: row.ward,
                status: row.status,
                patient: patient
            };
        });
        res.json(formattedBeds);
    } catch (err) {
        console.error("Error fetching beds:", err);
        res.status(500).json({ error: 'Database error fetching beds' });
    }
});

// POST /api/beds/allocate - Allocate a bed (Protected)
app.post('/api/beds/allocate', authenticateToken, async (req, res) => {
    const { bedId, status, patientName, time } = req.body;
    try {
        await pool.query(
            'UPDATE beds SET status = ?, patient_name = ?, allocation_time = ? WHERE id = ?',
            [status, patientName, time, bedId]
        );
        res.json({ message: `Bed ${bedId} updated successfully` });
    } catch (err) {
        console.error("Error allocating bed:", err);
        res.status(500).json({ error: 'Failed to allocate bed' });
    }
});

// POST /api/beds/discharge - Discharge a patient (Protected)
app.post('/api/beds/discharge', authenticateToken, async (req, res) => {
    const { bedId } = req.body;
    try {
        await pool.query(
            'UPDATE beds SET status = ?, patient_name = NULL, allocation_time = NULL WHERE id = ?',
            ['Available', bedId]
        );
        res.json({ message: `Bed ${bedId} discharged successfully` });
    } catch (err) {
        console.error("Error discharging bed:", err);
        res.status(500).json({ error: 'Failed to discharge patient' });
    }
});

// Initialize DB and start server
async function startServer() {
    try {
        const connection = await pool.getConnection();
        console.log('Connected to MySQL Database.');
        connection.release();
        
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('Database connection failed. Check your MySQL credentials in .env:', err.message);
        // We still start the server so the frontend can attempt to load, or provide a hint
        app.listen(PORT, () => {
             console.log(`Server running on http://localhost:${PORT} (but DB connection failed)`);
        });
    }
}

startServer();
