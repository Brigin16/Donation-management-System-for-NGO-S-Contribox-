const { pool } = require('./config/database');

async function testDatabase() {
    try {
        // Test connection
        console.log('Testing database connection...');
        const connection = await pool.getConnection();
        console.log('Successfully connected to database');

        // Check if events table exists and its structure
        console.log('\nChecking events table...');
        const [tables] = await connection.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = 'don' 
            AND TABLE_NAME = 'events'
        `);

        if (tables.length === 0) {
            console.error('Events table does not exist! Creating it...');
            await connection.query(`
                CREATE TABLE events (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    title VARCHAR(255) NOT NULL,
                    description TEXT,
                    date DATETIME NOT NULL,
                    location VARCHAR(255),
                    capacity INT,
                    status VARCHAR(50) DEFAULT 'upcoming',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            `);
            console.log('Events table created successfully');
        } else {
            console.log('Events table exists');
            // Check table structure
            const [columns] = await connection.query(`
                SHOW COLUMNS FROM events
            `);
            console.log('\nTable structure:');
            console.log(columns);
        }

        // Release the connection
        connection.release();
        console.log('\nDatabase check completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('Database test failed:', error);
        process.exit(1);
    }
}

testDatabase(); 