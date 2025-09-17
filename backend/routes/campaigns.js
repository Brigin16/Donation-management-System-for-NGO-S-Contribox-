const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Get all campaigns
router.get('/', authenticateToken, async (req, res) => {
    try {
        console.log('Fetching campaigns...');
        const [campaigns] = await pool.query(`
            SELECT 
                c.*,
                COUNT(d.id) as total_donations,
                COALESCE(SUM(d.amount), 0) as total_amount
            FROM campaigns c
            LEFT JOIN donations d ON c.id = d.campaign_id
            GROUP BY c.id
            ORDER BY c.created_at DESC
        `);
        console.log('Campaigns fetched:', campaigns.length);
        res.json(campaigns);
    } catch (error) {
        console.error('Error fetching campaigns:', error);
        res.status(500).json({ message: 'Error fetching campaigns' });
    }
});

// Get single campaign by ID
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        console.log('Fetching campaign:', id);
        
        const [campaigns] = await pool.query(`
            SELECT 
                c.*,
                COUNT(d.id) as total_donations,
                COALESCE(SUM(d.amount), 0) as total_amount
            FROM campaigns c
            LEFT JOIN donations d ON c.id = d.campaign_id
            WHERE c.id = ?
            GROUP BY c.id
        `, [id]);
        
        if (campaigns.length === 0) {
            return res.status(404).json({ message: 'Campaign not found' });
        }
        
        console.log('Campaign fetched:', campaigns[0]);
        res.json(campaigns[0]);
    } catch (error) {
        console.error('Error fetching campaign:', error);
        res.status(500).json({ message: 'Error fetching campaign' });
    }
});

// Create new campaign
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { title, description, goal_amount, start_date, end_date, status } = req.body;
        
        // Validate required fields
        if (!title || !goal_amount || !start_date || !end_date) {
            return res.status(400).json({ message: 'Title, goal amount, start date, and end date are required' });
        }

        // Validate dates
        const startDate = new Date(start_date);
        const endDate = new Date(end_date);
        if (startDate >= endDate) {
            return res.status(400).json({ message: 'End date must be after start date' });
        }

        // Validate status
        const validStatuses = ['active', 'completed', 'cancelled'];
        const normalizedStatus = (status || 'active').toLowerCase();
        if (!validStatuses.includes(normalizedStatus)) {
            return res.status(400).json({ message: 'Invalid status value' });
        }

        const [result] = await pool.query(
            'INSERT INTO campaigns (title, description, goal_amount, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?)',
            [title, description || '', parseFloat(goal_amount), start_date, end_date, normalizedStatus]
        );

        const [newCampaign] = await pool.query('SELECT * FROM campaigns WHERE id = ?', [result.insertId]);
        res.status(201).json(newCampaign[0]);
    } catch (error) {
        console.error('Error creating campaign:', error);
        res.status(500).json({ message: 'Error creating campaign' });
    }
});

// Update campaign
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, goal_amount, start_date, end_date, status } = req.body;
        
        // Check if campaign exists
        const [campaigns] = await pool.query('SELECT * FROM campaigns WHERE id = ?', [id]);
        if (campaigns.length === 0) {
            return res.status(404).json({ message: 'Campaign not found' });
        }

        // Validate dates if provided
        if (start_date && end_date) {
            const startDate = new Date(start_date);
            const endDate = new Date(end_date);
            if (startDate >= endDate) {
                return res.status(400).json({ message: 'End date must be after start date' });
            }
        }

        // Validate status if provided
        if (status) {
            const validStatuses = ['active', 'completed', 'cancelled'];
            const normalizedStatus = status.toLowerCase();
            if (!validStatuses.includes(normalizedStatus)) {
                return res.status(400).json({ message: 'Invalid status value' });
            }
        }

        await pool.query(
            'UPDATE campaigns SET title = ?, description = ?, goal_amount = ?, start_date = ?, end_date = ?, status = ? WHERE id = ?',
            [title, description, goal_amount, start_date, end_date, status, id]
        );

        const [updatedCampaign] = await pool.query('SELECT * FROM campaigns WHERE id = ?', [id]);
        res.json(updatedCampaign[0]);
    } catch (error) {
        console.error('Error updating campaign:', error);
        res.status(500).json({ message: 'Error updating campaign' });
    }
});

// Delete campaign
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if campaign has any donations
        const [donations] = await pool.query('SELECT id FROM donations WHERE campaign_id = ?', [id]);
        if (donations.length > 0) {
            return res.status(400).json({ 
                message: 'Cannot delete campaign with existing donations. Please delete donations first.' 
            });
        }

        await pool.query('DELETE FROM campaigns WHERE id = ?', [id]);
        res.json({ message: 'Campaign deleted successfully' });
    } catch (error) {
        console.error('Error deleting campaign:', error);
        res.status(500).json({ message: 'Error deleting campaign' });
    }
});

module.exports = router; 