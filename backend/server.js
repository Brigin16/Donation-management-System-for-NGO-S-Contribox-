const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool, testConnection, initDatabase } = require('./config/database');
const path = require('path');
const app = express();
const authRoutes = require('./routes/auth');
const donorsRoutes = require('./routes/donors');
const donationsRoutes = require('./routes/donations');
const campaignsRoutes = require('./routes/campaigns');
const eventsRoutes = require('./routes/events');

// JWT Secret
const JWT_SECRET = 'your-secret-key';

// Configure CORS
app.use(cors({
    origin: ['http://127.0.0.1:5500', 'http://localhost:5500', 'http://localhost:3000', 'http://localhost:3002', 'http://localhost:3003'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

app.use(express.json());

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Authentication token is required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            console.error('Token verification error:', err);
            return res.status(403).json({ message: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// API Routes - Define these BEFORE static file serving
app.use('/api/auth', authRoutes);
app.use('/api/donors', donorsRoutes);
app.use('/api/donations', donationsRoutes);
app.use('/api/campaigns', campaignsRoutes);
app.use('/api/events', eventsRoutes);

// Static file serving - AFTER API routes
app.use(express.static(path.join(__dirname, '../frontend')));

// Catch-all route - LAST
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/login.html'));
});

// Initialize database
async function initializeDatabase() {
    try {
        const isConnected = await testConnection();
        if (!isConnected) {
            throw new Error('Failed to connect to database');
        }

        // Check if tables exist
        const [tables] = await pool.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME IN ('users', 'campaigns', 'donors', 'donations', 'events', 'volunteers', 'event_volunteers', 'inventory', 'aid_distribution', 'reports', 'messages')
        `, [process.env.DB_NAME || 'don']);

        // Only create tables if they don't exist
        if (tables.length === 0) {
            console.log('Creating database tables...');
            
            // Create users table
            await pool.query(`
                CREATE TABLE IF NOT EXISTS users (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    email VARCHAR(255) NOT NULL UNIQUE,
                    password VARCHAR(255) NOT NULL,
                    phone VARCHAR(20),
                    address TEXT,
                    role ENUM('admin', 'user', 'donor') DEFAULT 'user',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Users table created');

            // Create donors table
            await pool.query(`
                CREATE TABLE IF NOT EXISTS donors (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    email VARCHAR(255) NOT NULL UNIQUE,
                    phone VARCHAR(20),
                    address TEXT,
                    type ENUM('individual', 'corporate', 'organization') DEFAULT 'individual',
                    status ENUM('active', 'inactive') DEFAULT 'active',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Donors table created');

            // Create campaigns table
            await pool.query(`
                CREATE TABLE IF NOT EXISTS campaigns (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    description TEXT,
                    goal_amount DECIMAL(10,2) NOT NULL,
                    current_amount DECIMAL(10,2) DEFAULT 0,
                    start_date DATE,
                    end_date DATE,
                    status ENUM('active', 'completed', 'cancelled') DEFAULT 'active',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Campaigns table created');

            // Create donations table
            await pool.query(`
                CREATE TABLE IF NOT EXISTS donations (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    donor_id INT NOT NULL,
                    campaign_id INT,
                    amount DECIMAL(10,2) NOT NULL,
                    payment_method ENUM('credit_card', 'bank_transfer', 'cash', 'check') NOT NULL,
                    transaction_id VARCHAR(255),
                    status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
                    notes TEXT,
                    donation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (donor_id) REFERENCES donors(id),
                    FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
                )
            `);
            console.log('Donations table created');

            // Create events table
            await pool.query(`
                CREATE TABLE IF NOT EXISTS events (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    description TEXT,
                    date DATE NOT NULL,
                    time TIME DEFAULT '00:00:00',
                    location VARCHAR(255),
                    max_volunteers INT DEFAULT 0,
                    status ENUM('upcoming', 'ongoing', 'completed', 'cancelled') DEFAULT 'upcoming',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Events table created');

            // Create inventory table
            await pool.query(`
                CREATE TABLE inventory (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    campaign_id INT NOT NULL,
                    item_name VARCHAR(100) NOT NULL,
                    quantity INT NOT NULL DEFAULT 0,
                    unit_price DECIMAL(10,2) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
                )
            `);
            console.log('Inventory table created');

            // Create aid_distribution table
            await pool.query(`
                CREATE TABLE aid_distribution (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    campaign_id INT NOT NULL,
                    inventory_id INT NOT NULL,
                    quantity INT NOT NULL,
                    distribution_date DATE NOT NULL,
                    recipient_name VARCHAR(100) NOT NULL,
                    recipient_contact VARCHAR(100),
                    notes TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
                    FOREIGN KEY (inventory_id) REFERENCES inventory(id) ON DELETE CASCADE
                )
            `);
            console.log('Aid distribution table created');

            // Create reports table
            await pool.query(`
                CREATE TABLE reports (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT NOT NULL,
                    report_type ENUM('campaign', 'donation', 'event', 'inventory') NOT NULL,
                    title VARCHAR(100) NOT NULL,
                    content TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )
            `);
            console.log('Reports table created');

            // Create messages table
            await pool.query(`
                CREATE TABLE messages (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    sender_id INT NOT NULL,
                    receiver_id INT NOT NULL,
                    subject VARCHAR(100) NOT NULL,
                    content TEXT NOT NULL,
                    is_read BOOLEAN DEFAULT FALSE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
                    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
                )
            `);
            console.log('Messages table created');

            // Create volunteers table
            await pool.query(`
                CREATE TABLE volunteers (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    first_name VARCHAR(50) NOT NULL,
                    last_name VARCHAR(50) NOT NULL,
                    email VARCHAR(100) NOT NULL UNIQUE,
                    phone VARCHAR(20),
                    status ENUM('active', 'inactive') DEFAULT 'active',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Volunteers table created');

            // Create event_volunteers table
            await pool.query(`
                CREATE TABLE event_volunteers (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    event_id INT NOT NULL,
                    volunteer_id INT NOT NULL,
                    role VARCHAR(50) DEFAULT 'participant',
                    hours DECIMAL(5,2) DEFAULT 0,
                    status ENUM('registered', 'confirmed', 'attended', 'cancelled') DEFAULT 'registered',
                    notes TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
                    FOREIGN KEY (volunteer_id) REFERENCES volunteers(id) ON DELETE CASCADE
                )
            `);
            console.log('Event volunteers table created');

            // Create a default admin user
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash('admin123', salt);
            await pool.query(`
                INSERT INTO users (name, email, password, role) 
                VALUES (?, ?, ?, ?)
            `, ['Admin User', 'admin@example.com', hashedPassword, 'admin']);
            console.log('Default admin user created');
        } else {
            console.log('Database tables already exist');
        }

        return true;
    } catch (error) {
        console.error('Database initialization error:', error);
        throw error;
    }
}

const PORT = process.env.PORT || 3002;

// Function to start server on a given port
function startServer() {
    app.listen(PORT, async () => {
        try {
            await initializeDatabase();
            console.log(`Server running on port ${PORT}`);
        } catch (error) {
            console.error('Error starting server:', error);
        }
    }).on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`Port ${PORT} is in use. Please close any other instances of the server.`);
            process.exit(1);
        } else {
            console.error('Server error:', err);
            process.exit(1);
        }
    });
}

// Start server
startServer(); 