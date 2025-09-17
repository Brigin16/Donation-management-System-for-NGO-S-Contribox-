const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Get all donors
router.get('/', authenticateToken, async (req, res) => {
    try {
        console.log('Fetching donors...');
        const [donors] = await pool.query(`
            SELECT 
                d.*,
                COUNT(dn.id) as total_donations,
                MAX(dn.donation_date) as last_donation_date
            FROM donors d
            LEFT JOIN donations dn ON d.id = dn.donor_id
            GROUP BY d.id
            ORDER BY d.created_at DESC
        `);
        console.log('Donors fetched:', donors.length);
        res.json(donors);
    } catch (error) {
        console.error('Error fetching donors:', error);
        res.status(500).json({ message: 'Error fetching donors' });
    }
});

// Get single donor by ID
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        console.log('Fetching donor:', id);
        
        const [donors] = await pool.query(`
            SELECT 
                d.*,
                COUNT(dn.id) as total_donations,
                MAX(dn.donation_date) as last_donation_date
            FROM donors d
            LEFT JOIN donations dn ON d.id = dn.donor_id
            WHERE d.id = ?
            GROUP BY d.id
        `, [id]);
        
        if (donors.length === 0) {
            return res.status(404).json({ message: 'Donor not found' });
        }
        
        console.log('Donor fetched:', donors[0]);
        res.json(donors[0]);
    } catch (error) {
        console.error('Error fetching donor:', error);
        res.status(500).json({ message: 'Error fetching donor' });
    }
});

// Create new donor
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { name, email, phone, address, type, status } = req.body;
        
        // Validate required fields
        if (!name || !email) {
            return res.status(400).json({ message: 'Name and email are required' });
        }

        // Check if email already exists
        const [existingDonors] = await pool.query('SELECT id FROM donors WHERE email = ?', [email]);
        if (existingDonors.length > 0) {
            return res.status(400).json({ message: 'Email already registered' });
        }

        const [result] = await pool.query(
            'INSERT INTO donors (name, email, phone, address, type, status) VALUES (?, ?, ?, ?, ?, ?)',
            [name, email, phone || null, address || null, type || 'individual', status || 'active']
        );

        const [newDonor] = await pool.query('SELECT * FROM donors WHERE id = ?', [result.insertId]);
        res.status(201).json(newDonor[0]);
    } catch (error) {
        console.error('Error creating donor:', error);
        res.status(500).json({ message: 'Error creating donor' });
    }
});

// Update donor
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, address, type, status } = req.body;
        
        // Check if email is being changed and if it already exists
        if (email) {
            const [existingDonors] = await pool.query(
                'SELECT id FROM donors WHERE email = ? AND id != ?',
                [email, id]
            );
            if (existingDonors.length > 0) {
                return res.status(400).json({ message: 'Email already registered' });
            }
        }

        await pool.query(
            'UPDATE donors SET name = ?, email = ?, phone = ?, address = ?, type = ?, status = ? WHERE id = ?',
            [name, email, phone, address, type, status, id]
        );

        const [updatedDonor] = await pool.query('SELECT * FROM donors WHERE id = ?', [id]);
        res.json(updatedDonor[0]);
    } catch (error) {
        console.error('Error updating donor:', error);
        res.status(500).json({ message: 'Error updating donor' });
    }
});

// Delete donor
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if donor has any donations
        const [donations] = await pool.query('SELECT id FROM donations WHERE donor_id = ?', [id]);
        if (donations.length > 0) {
            return res.status(400).json({ 
                message: 'Cannot delete donor with existing donations. Please delete donations first.' 
            });
        }

        await pool.query('DELETE FROM donors WHERE id = ?', [id]);
        res.json({ message: 'Donor deleted successfully' });
    } catch (error) {
        console.error('Error deleting donor:', error);
        res.status(500).json({ message: 'Error deleting donor' });
    }
});

// Get donor's donation history
router.get('/:id/donations', authenticateToken, async (req, res) => {
    try {
        const [donations] = await pool.query(`
            SELECT 
                d.*,
                c.title as campaign_name
            FROM donations d
            LEFT JOIN campaigns c ON d.campaign_id = c.id
            WHERE d.donor_id = ?
            ORDER BY d.donation_date DESC
        `, [req.params.id]);

        res.json(donations);
    } catch (error) {
        console.error('Error fetching donor donations:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router; 