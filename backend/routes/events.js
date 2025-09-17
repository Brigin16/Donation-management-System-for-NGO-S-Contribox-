const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Get event statistics
router.get('/stats', authenticateToken, async (req, res) => {
    try {
        // Get total events
        const [totalResult] = await pool.query('SELECT COUNT(*) as total FROM events');
        const totalEvents = totalResult[0].total;

        // Get upcoming events
        const [upcomingResult] = await pool.query('SELECT COUNT(*) as upcoming FROM events WHERE date >= CURRENT_DATE()');
        const upcomingEvents = upcomingResult[0].upcoming;

        // Get total volunteers registered for events
        const [volunteersResult] = await pool.query('SELECT COUNT(DISTINCT volunteer_id) as total FROM volunteer_events');
        const totalVolunteers = volunteersResult[0].total;

        // Get events this month
        const [monthlyResult] = await pool.query(`
            SELECT COUNT(*) as monthly 
            FROM events 
            WHERE MONTH(date) = MONTH(CURRENT_DATE()) 
            AND YEAR(date) = YEAR(CURRENT_DATE())
        `);
        const monthlyEvents = monthlyResult[0].monthly;

        res.json({
            totalEvents,
            upcomingEvents,
            totalVolunteers,
            monthlyEvents
        });
    } catch (error) {
        console.error('Error fetching event stats:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all events
router.get('/', authenticateToken, async (req, res) => {
    try {
        console.log('Fetching events...');
        const [events] = await pool.query(`
            SELECT 
                e.*,
                COUNT(ev.id) as total_volunteers
            FROM events e
            LEFT JOIN event_volunteers ev ON e.id = ev.event_id
            GROUP BY e.id
            ORDER BY e.date DESC
        `);
        console.log('Events fetched:', events.length);
        res.json(events);
    } catch (error) {
        console.error('Error fetching events:', error);
        res.status(500).json({ message: 'Error fetching events' });
    }
});

// Get single event by ID
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        console.log('Fetching event:', id);
        
        const [events] = await pool.query(`
            SELECT 
                e.*,
                COUNT(ev.id) as total_volunteers
            FROM events e
            LEFT JOIN event_volunteers ev ON e.id = ev.event_id
            WHERE e.id = ?
            GROUP BY e.id
        `, [id]);
        
        if (events.length === 0) {
            return res.status(404).json({ message: 'Event not found' });
        }
        
        console.log('Event fetched:', events[0]);
        res.json(events[0]);
    } catch (error) {
        console.error('Error fetching event:', error);
        res.status(500).json({ message: 'Error fetching event' });
    }
});

// Create new event
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { title, description, date, time, location, max_volunteers, status } = req.body;
        
        // Validate required fields
        if (!title || !date) {
            return res.status(400).json({ message: 'Title and date are required' });
        }

        // Validate date
        const eventDate = new Date(date);
        if (isNaN(eventDate.getTime())) {
            return res.status(400).json({ message: 'Invalid date format' });
        }

        // Validate status
        const validStatuses = ['upcoming', 'ongoing', 'completed', 'cancelled'];
        const normalizedStatus = (status || 'upcoming').toLowerCase();
        if (!validStatuses.includes(normalizedStatus)) {
            return res.status(400).json({ message: 'Invalid status value' });
        }

        const [result] = await pool.query(
            'INSERT INTO events (title, description, date, time, location, max_volunteers, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [title, description || '', date, time || '00:00:00', location || '', max_volunteers || 0, normalizedStatus]
        );

        const [newEvent] = await pool.query('SELECT * FROM events WHERE id = ?', [result.insertId]);
        res.status(201).json(newEvent[0]);
    } catch (error) {
        console.error('Error creating event:', error);
        res.status(500).json({ message: 'Error creating event' });
    }
});

// Update event
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, date, time, location, max_volunteers, status } = req.body;
        
        // Check if event exists
        const [events] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);
        if (events.length === 0) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Validate date if provided
        if (date) {
            const eventDate = new Date(date);
            if (isNaN(eventDate.getTime())) {
                return res.status(400).json({ message: 'Invalid date format' });
            }
        }

        // Validate status if provided
        if (status) {
            const validStatuses = ['upcoming', 'ongoing', 'completed', 'cancelled'];
            const normalizedStatus = status.toLowerCase();
            if (!validStatuses.includes(normalizedStatus)) {
                return res.status(400).json({ message: 'Invalid status value' });
            }
        }

        await pool.query(
            'UPDATE events SET title = ?, description = ?, date = ?, time = ?, location = ?, max_volunteers = ?, status = ? WHERE id = ?',
            [title, description, date, time, location, max_volunteers, status, id]
        );

        const [updatedEvent] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);
        res.json(updatedEvent[0]);
    } catch (error) {
        console.error('Error updating event:', error);
        res.status(500).json({ message: 'Error updating event' });
    }
});

// Delete event
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if event has any volunteers
        const [volunteers] = await pool.query('SELECT id FROM event_volunteers WHERE event_id = ?', [id]);
        if (volunteers.length > 0) {
            return res.status(400).json({ 
                message: 'Cannot delete event with registered volunteers. Please remove volunteers first.' 
            });
        }

        await pool.query('DELETE FROM events WHERE id = ?', [id]);
        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        console.error('Error deleting event:', error);
        res.status(500).json({ message: 'Error deleting event' });
    }
});

// Get event volunteers
router.get('/:id/volunteers', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        console.log('Fetching event volunteers:', id);
        
        const [volunteers] = await pool.query(`
            SELECT 
                ev.*,
                u.name,
                u.email,
                u.phone
            FROM event_volunteers ev
            JOIN users u ON ev.user_id = u.id
            WHERE ev.event_id = ?
            ORDER BY ev.created_at DESC
        `, [id]);
        
        console.log('Volunteers fetched:', volunteers.length);
        res.json(volunteers);
    } catch (error) {
        console.error('Error fetching event volunteers:', error);
        res.status(500).json({ message: 'Error fetching event volunteers' });
    }
});

// Add volunteer to event
router.post('/:id/volunteers', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { user_id, role, hours, status, notes } = req.body;
        
        // Check if event exists
        const [events] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);
        if (events.length === 0) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Check if user exists
        const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [user_id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if user is already registered
        const [existingVolunteers] = await pool.query(
            'SELECT * FROM event_volunteers WHERE event_id = ? AND user_id = ?',
            [id, user_id]
        );
        if (existingVolunteers.length > 0) {
            return res.status(400).json({ message: 'User is already registered for this event' });
        }

        // Check if event has reached maximum volunteers
        const [volunteerCount] = await pool.query(
            'SELECT COUNT(*) as count FROM event_volunteers WHERE event_id = ?',
            [id]
        );
        if (volunteerCount[0].count >= events[0].max_volunteers) {
            return res.status(400).json({ message: 'Event has reached maximum number of volunteers' });
        }

        const [result] = await pool.query(
            'INSERT INTO event_volunteers (event_id, user_id, role, hours, status, notes) VALUES (?, ?, ?, ?, ?, ?)',
            [id, user_id, role || 'participant', hours || 0, status || 'registered', notes || '']
        );

        const [newVolunteer] = await pool.query(`
            SELECT 
                ev.*,
                u.name,
                u.email,
                u.phone
            FROM event_volunteers ev
            JOIN users u ON ev.user_id = u.id
            WHERE ev.id = ?
        `, [result.insertId]);

        res.status(201).json(newVolunteer[0]);
    } catch (error) {
        console.error('Error adding volunteer:', error);
        res.status(500).json({ message: 'Error adding volunteer' });
    }
});

// Update volunteer status
router.put('/:id/volunteers/:volunteerId', authenticateToken, async (req, res) => {
    try {
        const { id, volunteerId } = req.params;
        const { status } = req.body;
        
        // Validate status
        const validStatuses = ['registered', 'confirmed', 'attended', 'cancelled'];
        const normalizedStatus = status.toLowerCase();
        if (!validStatuses.includes(normalizedStatus)) {
            return res.status(400).json({ message: 'Invalid status value' });
        }

        await pool.query(
            'UPDATE event_volunteers SET status = ? WHERE id = ? AND event_id = ?',
            [normalizedStatus, volunteerId, id]
        );

        const [updatedVolunteer] = await pool.query(`
            SELECT 
                ev.*,
                u.name,
                u.email,
                u.phone
            FROM event_volunteers ev
            JOIN users u ON ev.user_id = u.id
            WHERE ev.id = ?
        `, [volunteerId]);

        res.json(updatedVolunteer[0]);
    } catch (error) {
        console.error('Error updating volunteer status:', error);
        res.status(500).json({ message: 'Error updating volunteer status' });
    }
});

// Remove volunteer from event
router.delete('/:id/volunteers/:volunteerId', authenticateToken, async (req, res) => {
    try {
        const { id, volunteerId } = req.params;
        
        await pool.query(
            'DELETE FROM event_volunteers WHERE id = ? AND event_id = ?',
            [volunteerId, id]
        );

        res.json({ message: 'Volunteer removed successfully' });
    } catch (error) {
        console.error('Error removing volunteer:', error);
        res.status(500).json({ message: 'Error removing volunteer' });
    }
});

module.exports = router; 