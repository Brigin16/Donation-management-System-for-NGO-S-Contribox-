const { pool, testConnection } = require('./config/database');

async function testDatabase() {
    try {
        // Test connection
        console.log('Testing database connection...');
        const isConnected = await testConnection();
        if (!isConnected) {
            console.error('Failed to connect to database');
            return;
        }

        // Check if campaigns table exists
        console.log('\nChecking campaigns table...');
        const [tables] = await pool.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = 'don' 
            AND TABLE_NAME = 'campaigns'
        `);

        if (tables.length === 0) {
            console.error('Campaigns table does not exist!');
            return;
        }

        console.log('Campaigns table exists');

        // Check table structure
        const [columns] = await pool.query('SHOW COLUMNS FROM campaigns');
        console.log('\nCampaigns table structure:');
        console.log(columns);

        // Try to insert a test campaign
        console.log('\nTesting campaign insertion...');
        const [result] = await pool.query(`
            INSERT INTO campaigns 
            (title, description, goal_amount, start_date, end_date, status)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            'Test Campaign',
            'This is a test campaign',
            1000.00,
            '2024-01-01',
            '2024-12-31',
            'active'
        ]);

        console.log('Test campaign inserted successfully');

        // Get all campaigns
        const [campaigns] = await pool.query('SELECT * FROM campaigns');
        console.log('\nCurrent campaigns in database:');
        console.log(campaigns);

        // Clean up test data
        await pool.query('DELETE FROM campaigns WHERE title = ?', ['Test Campaign']);
        console.log('\nTest campaign removed');

        console.log('\nDatabase test completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('Database test failed:', error);
        process.exit(1);
    }
}

testDatabase(); 