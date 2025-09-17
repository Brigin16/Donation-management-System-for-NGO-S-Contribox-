const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Get all donations
router.get('/', authenticateToken, async (req, res) => {
    try {
        console.log('Fetching donations...');
        const [donations] = await pool.query(`
            SELECT 
                d.*,
                dn.name as donor_name,
                dn.email as donor_email,
                c.title as campaign_title
            FROM donations d
            LEFT JOIN donors dn ON d.donor_id = dn.id
            LEFT JOIN campaigns c ON d.campaign_id = c.id
            ORDER BY d.donation_date DESC
        `);
        console.log('Donations fetched:', donations.length);
        res.json(donations);
    } catch (error) {
        console.error('Error fetching donations:', error);
        res.status(500).json({ message: 'Error fetching donations' });
    }
});

// Get single donation by ID
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        console.log('Fetching donation:', id);
        
        const [donations] = await pool.query(`
            SELECT 
                d.*,
                dn.name as donor_name,
                dn.email as donor_email,
                c.title as campaign_title
            FROM donations d
            LEFT JOIN donors dn ON d.donor_id = dn.id
            LEFT JOIN campaigns c ON d.campaign_id = c.id
            WHERE d.id = ?
        `, [id]);
        
        if (donations.length === 0) {
            return res.status(404).json({ message: 'Donation not found' });
        }
        
        console.log('Donation fetched:', donations[0]);
        res.json(donations[0]);
    } catch (error) {
        console.error('Error fetching donation:', error);
        res.status(500).json({ message: 'Error fetching donation' });
    }
});

// Create new donation
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { donor_id, campaign_id, amount, payment_method, transaction_id, notes } = req.body;
        
        // Validate required fields
        if (!donor_id || !amount || !payment_method) {
            return res.status(400).json({ message: 'Donor ID, amount, and payment method are required' });
        }

        // Check if donor exists
        const [donors] = await pool.query('SELECT id FROM donors WHERE id = ?', [donor_id]);
        if (donors.length === 0) {
            return res.status(400).json({ message: 'Donor not found' });
        }

        // Check if campaign exists if provided
        if (campaign_id) {
            const [campaigns] = await pool.query('SELECT id FROM campaigns WHERE id = ?', [campaign_id]);
            if (campaigns.length === 0) {
                return res.status(400).json({ message: 'Campaign not found' });
            }
        }

        const [result] = await pool.query(
            'INSERT INTO donations (donor_id, campaign_id, amount, payment_method, transaction_id, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [donor_id, campaign_id || null, amount, payment_method, transaction_id || null, notes || null, 'completed']
        );

        // Update campaign total if campaign_id is provided
        if (campaign_id) {
            await pool.query(
                'UPDATE campaigns SET current_amount = current_amount + ? WHERE id = ?',
                [amount, campaign_id]
            );
        }

        const [newDonation] = await pool.query('SELECT * FROM donations WHERE id = ?', [result.insertId]);
        res.status(201).json(newDonation[0]);
    } catch (error) {
        console.error('Error creating donation:', error);
        res.status(500).json({ message: 'Error creating donation' });
    }
});

// Update donation
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { amount, payment_method, transaction_id, notes, status } = req.body;
        
        // Get current donation
        const [donations] = await pool.query('SELECT * FROM donations WHERE id = ?', [id]);
        if (donations.length === 0) {
            return res.status(404).json({ message: 'Donation not found' });
        }

        const currentDonation = donations[0];

        await pool.query(
            'UPDATE donations SET amount = ?, payment_method = ?, transaction_id = ?, notes = ?, status = ? WHERE id = ?',
            [amount, payment_method, transaction_id, notes, status, id]
        );

        // Update campaign total if amount changed and campaign_id exists
        if (currentDonation.campaign_id && amount !== currentDonation.amount) {
            const difference = amount - currentDonation.amount;
            await pool.query(
                'UPDATE campaigns SET current_amount = current_amount + ? WHERE id = ?',
                [difference, currentDonation.campaign_id]
            );
        }

        const [updatedDonation] = await pool.query('SELECT * FROM donations WHERE id = ?', [id]);
        res.json(updatedDonation[0]);
    } catch (error) {
        console.error('Error updating donation:', error);
        res.status(500).json({ message: 'Error updating donation' });
    }
});

// Delete donation
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        // Get donation details
        const [donations] = await pool.query('SELECT * FROM donations WHERE id = ?', [id]);
        if (donations.length === 0) {
            return res.status(404).json({ message: 'Donation not found' });
        }

        const donation = donations[0];

        // Delete donation
        await pool.query('DELETE FROM donations WHERE id = ?', [id]);

        // Update campaign total if campaign_id exists
        if (donation.campaign_id) {
            await pool.query(
                'UPDATE campaigns SET current_amount = current_amount - ? WHERE id = ?',
                [donation.amount, donation.campaign_id]
            );
        }

        res.json({ message: 'Donation deleted successfully' });
    } catch (error) {
        console.error('Error deleting donation:', error);
        res.status(500).json({ message: 'Error deleting donation' });
    }
});

module.exports = router; 