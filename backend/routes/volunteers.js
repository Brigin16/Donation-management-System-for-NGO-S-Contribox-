const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth } = require('../middleware/auth');

// Get volunteer statistics
router.get('/stats', auth, async (req, res) => {
    try {
        // Get total volunteers
        const [totalResult] = await db.query('SELECT COUNT(*) as total FROM volunteers');
        const totalVolunteers = totalResult[0].total;

        // Get active volunteers
        const [activeResult] = await db.query('SELECT COUNT(*) as active FROM volunteers WHERE status = "active"');
        const activeVolunteers = activeResult[0].active;

        // Get total hours contributed
        const [hoursResult] = await db.query('SELECT SUM(hours_contributed) as total FROM volunteer_events');
        const totalHours = hoursResult[0].total || 0;

        // Get events this month
        const [eventsResult] = await db.query(`
            SELECT COUNT(DISTINCT event_id) as monthly 
            FROM volunteer_events 
            WHERE MONTH(created_at) = MONTH(CURRENT_DATE()) 
            AND YEAR(created_at) = YEAR(CURRENT_DATE())
        `);
        const monthlyEvents = eventsResult[0].monthly;

        res.json({
            totalVolunteers,
            activeVolunteers,
            totalHours,
            monthlyEvents
        });
    } catch (error) {
        console.error('Error fetching volunteer stats:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all volunteers
router.get('/', auth, async (req, res) => {
    try {
        const [volunteers] = await db.query(`
            SELECT 
                v.*,
                COUNT(ve.id) as total_events,
                SUM(ve.hours_contributed) as total_hours
            FROM volunteers v
            LEFT JOIN volunteer_events ve ON v.id = ve.volunteer_id
            GROUP BY v.id
            ORDER BY v.created_at DESC
        `);
        res.json(volunteers);
    } catch (error) {
        console.error('Error fetching volunteers:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get a single volunteer
router.get('/:id', auth, async (req, res) => {
    try {
        const [volunteers] = await db.query(
            'SELECT * FROM volunteers WHERE id = ?',
            [req.params.id]
        );

        if (volunteers.length === 0) {
            return res.status(404).json({ message: 'Volunteer not found' });
        }

        res.json(volunteers[0]);
    } catch (error) {
        console.error('Error fetching volunteer:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Create a new volunteer
router.post('/', auth, async (req, res) => {
    try {
        const { name, email, phone, address, skills, availability, status } = req.body;

        // Validate required fields
        if (!name || !email) {
            return res.status(400).json({ message: 'Name and email are required' });
        }

        // Check if email already exists
        const [existing] = await db.query(
            'SELECT id FROM volunteers WHERE email = ?',
            [email]
        );

        if (existing.length > 0) {
            return res.status(400).json({ message: 'Email already registered' });
        }

        // Insert new volunteer
        const [result] = await db.query(
            'INSERT INTO volunteers (name, email, phone, address, skills, availability, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [name, email, phone, address, skills, availability, status || 'pending']
        );

        res.status(201).json({
            id: result.insertId,
            name,
            email,
            phone,
            address,
            skills,
            availability,
            status: status || 'pending'
        });
    } catch (error) {
        console.error('Error creating volunteer:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update a volunteer
router.put('/:id', auth, async (req, res) => {
    try {
        const { name, email, phone, address, skills, availability, status } = req.body;

        // Validate required fields
        if (!name || !email) {
            return res.status(400).json({ message: 'Name and email are required' });
        }

        // Check if volunteer exists
        const [volunteers] = await db.query(
            'SELECT id FROM volunteers WHERE id = ?',
            [req.params.id]
        );

        if (volunteers.length === 0) {
            return res.status(404).json({ message: 'Volunteer not found' });
        }

        // Check if email is being changed and if it already exists
        if (email !== volunteers[0].email) {
            const [existing] = await db.query(
                'SELECT id FROM volunteers WHERE email = ? AND id != ?',
                [email, req.params.id]
            );

            if (existing.length > 0) {
                return res.status(400).json({ message: 'Email already registered' });
            }
        }

        // Update volunteer
        await db.query(
            'UPDATE volunteers SET name = ?, email = ?, phone = ?, address = ?, skills = ?, availability = ?, status = ? WHERE id = ?',
            [name, email, phone, address, skills, availability, status, req.params.id]
        );

        res.json({
            id: req.params.id,
            name,
            email,
            phone,
            address,
            skills,
            availability,
            status
        });
    } catch (error) {
        console.error('Error updating volunteer:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Delete a volunteer
router.delete('/:id', auth, async (req, res) => {
    try {
        // Check if volunteer exists
        const [volunteers] = await db.query(
            'SELECT id FROM volunteers WHERE id = ?',
            [req.params.id]
        );

        if (volunteers.length === 0) {
            return res.status(404).json({ message: 'Volunteer not found' });
        }

        // Delete volunteer
        await db.query('DELETE FROM volunteers WHERE id = ?', [req.params.id]);

        res.json({ message: 'Volunteer deleted successfully' });
    } catch (error) {
        console.error('Error deleting volunteer:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get volunteer's event history
router.get('/:id/events', auth, async (req, res) => {
    try {
        const [events] = await db.query(`
            SELECT 
                ve.*,
                e.title as event_title,
                e.date as event_date
            FROM volunteer_events ve
            LEFT JOIN events e ON ve.event_id = e.id
            WHERE ve.volunteer_id = ?
            ORDER BY ve.created_at DESC
        `, [req.params.id]);

        res.json(events);
    } catch (error) {
        console.error('Error fetching volunteer events:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Register volunteer for an event
router.post('/:id/events', auth, async (req, res) => {
    try {
        const { event_id, role, notes } = req.body;
        const volunteer_id = req.params.id;

        // Validate required fields
        if (!event_id) {
            return res.status(400).json({ message: 'Event ID is required' });
        }

        // Check if volunteer exists
        const [volunteers] = await db.query(
            'SELECT id FROM volunteers WHERE id = ?',
            [volunteer_id]
        );

        if (volunteers.length === 0) {
            return res.status(404).json({ message: 'Volunteer not found' });
        }

        // Check if event exists
        const [events] = await db.query(
            'SELECT id FROM events WHERE id = ?',
            [event_id]
        );

        if (events.length === 0) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Check if volunteer is already registered for this event
        const [existing] = await db.query(
            'SELECT id FROM volunteer_events WHERE volunteer_id = ? AND event_id = ?',
            [volunteer_id, event_id]
        );

        if (existing.length > 0) {
            return res.status(400).json({ message: 'Volunteer already registered for this event' });
        }

        // Register volunteer for event
        const [result] = await db.query(
            'INSERT INTO volunteer_events (volunteer_id, event_id, role, notes) VALUES (?, ?, ?, ?)',
            [volunteer_id, event_id, role, notes]
        );

        // Get the created registration with event details
        const [registrations] = await db.query(`
            SELECT 
                ve.*,
                e.title as event_title,
                e.date as event_date
            FROM volunteer_events ve
            LEFT JOIN events e ON ve.event_id = e.id
            WHERE ve.id = ?
        `, [result.insertId]);

        res.status(201).json(registrations[0]);
    } catch (error) {
        console.error('Error registering volunteer for event:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update volunteer event registration
router.put('/:id/events/:eventId', auth, async (req, res) => {
    try {
        const { role, hours_contributed, status, notes } = req.body;
        const volunteer_id = req.params.id;
        const event_id = req.params.eventId;

        // Check if registration exists
        const [registrations] = await db.query(
            'SELECT id FROM volunteer_events WHERE volunteer_id = ? AND event_id = ?',
            [volunteer_id, event_id]
        );

        if (registrations.length === 0) {
            return res.status(404).json({ message: 'Registration not found' });
        }

        // Update registration
        await db.query(
            'UPDATE volunteer_events SET role = ?, hours_contributed = ?, status = ?, notes = ? WHERE volunteer_id = ? AND event_id = ?',
            [role, hours_contributed, status, notes, volunteer_id, event_id]
        );

        // Get the updated registration with event details
        const [updatedRegistrations] = await db.query(`
            SELECT 
                ve.*,
                e.title as event_title,
                e.date as event_date
            FROM volunteer_events ve
            LEFT JOIN events e ON ve.event_id = e.id
            WHERE ve.volunteer_id = ? AND ve.event_id = ?
        `, [volunteer_id, event_id]);

        res.json(updatedRegistrations[0]);
    } catch (error) {
        console.error('Error updating volunteer event registration:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router; 