document.addEventListener('DOMContentLoaded', async () => {
    // API Base URL - Updated to match your backend server port
    const API_BASE_URL = 'http://localhost:3002/api';

    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // DOM Elements
    const eventGrid = document.querySelector('.event-grid');
    const addEventBtn = document.querySelector('.add-event-btn');
    const eventModal = document.getElementById('eventModal');
    const viewEventModal = document.getElementById('viewEventModal');
    const volunteerModal = document.getElementById('volunteerModal');
    const eventForm = document.getElementById('eventForm');
    const volunteerForm = document.getElementById('volunteerForm');
    const searchInput = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const sortBy = document.getElementById('sortBy');
    const closeButtons = document.querySelectorAll('.close-modal');
    const loadingSpinner = document.querySelector('.loading-spinner');

    // Event Statistics
    const totalEventsEl = document.getElementById('totalEvents');
    const upcomingEventsEl = document.getElementById('upcomingEvents');
    const totalVolunteersEl = document.getElementById('totalVolunteers');
    const monthlyEventsEl = document.getElementById('monthlyEvents');

    // Check if API is available
    async function checkAPIAvailability() {
        try {
            const response = await fetch(`${API_BASE_URL}/events`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
                }
            });
            return response.ok || response.status === 401; // Server is up even if unauthorized
        } catch (error) {
            console.error('API server is not available:', error);
            return false;
        }
    }

    // Fetch and display events with better error handling
    async function fetchEvents() {
        try {
            showLoading();
            console.log('Fetching events from:', `${API_BASE_URL}/events`);
            console.log('Using token:', token);

            const response = await fetch(`${API_BASE_URL}/events`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            });
            
            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);
            
            if (response.status === 401) {
                localStorage.removeItem('token');
                window.location.href = 'login.html';
                return;
            }
            
            let data;
            try {
                const text = await response.text();
                console.log('Raw response:', text);
                data = JSON.parse(text);
            } catch (error) {
                console.error('Error parsing response:', error);
                throw new Error('Unable to parse server response. Please try again.');
            }

            if (!response.ok) {
                throw new Error(data.message || 'Failed to fetch events');
            }

            if (!Array.isArray(data)) {
                console.error('Invalid response format:', data);
                throw new Error('Invalid response format from server');
            }

            console.log('Parsed data:', data);
            const filteredEvents = filterAndSortEvents(data);
            displayEvents(filteredEvents);
            updateEventStats(data);
        } catch (error) {
            console.error('Error fetching events:', error);
            
            // Clear the events grid and show a message
            if (eventGrid) {
                eventGrid.innerHTML = `
                    <div class="error-message" style="text-align: center; padding: 20px;">
                        <i class="fas fa-exclamation-circle"></i>
                        <p>${error.message}</p>
                        <button onclick="window.location.reload()" class="btn btn-primary">
                            <i class="fas fa-sync"></i> Retry
                        </button>
                    </div>
                `;
            }
            showError(error.message || 'Failed to load events. Please try again.');
        } finally {
            hideLoading();
        }
    }

    // Display events in the grid
    function displayEvents(events) {
        eventGrid.innerHTML = '';
        
        if (events.length === 0) {
            eventGrid.innerHTML = '<p class="no-events">No events found</p>';
            return;
        }

        events.forEach(event => {
            const eventCard = createEventCard(event);
            eventGrid.appendChild(eventCard);
        });
    }

    // Create event card element
    function createEventCard(event) {
        const card = document.createElement('div');
        card.className = 'event-card';
        
        const startDate = new Date(event.event_date);
        const endDate = event.end_date ? new Date(event.end_date) : null;
        
        const formattedStartDate = startDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        const formattedEndDate = endDate ? endDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }) : '';

        const dateDisplay = endDate ? `${formattedStartDate} - ${formattedEndDate}` : formattedStartDate;

        card.innerHTML = `
            <div class="event-card-header">
                <h3>${event.title}</h3>
                <span class="status ${event.status}">${event.status}</span>
            </div>
            <div class="event-card-body">
                <div class="event-info">
                    <p><i class="fas fa-calendar"></i> ${dateDisplay}</p>
                    <p><i class="fas fa-map-marker-alt"></i> ${event.location || 'No location specified'}</p>
                    <p><i class="fas fa-users"></i> ${event.volunteer_count || 0} volunteers</p>
                </div>
                <div class="event-description">
                    <p>${event.description || 'No description available'}</p>
                </div>
            </div>
            <div class="event-card-footer">
                <div class="event-actions">
                    <button class="btn btn-primary btn-view" data-id="${event.id}">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-secondary btn-edit" data-id="${event.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-success btn-volunteer" data-id="${event.id}">
                        <i class="fas fa-user-plus"></i>
                    </button>
                    <button class="btn btn-danger btn-delete" data-id="${event.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;

        // Add event listeners to buttons
        const viewBtn = card.querySelector('.btn-view');
        const editBtn = card.querySelector('.btn-edit');
        const volunteerBtn = card.querySelector('.btn-volunteer');
        const deleteBtn = card.querySelector('.btn-delete');

        viewBtn.addEventListener('click', () => viewEvent(event.id));
        editBtn.addEventListener('click', () => editEvent(event.id));
        volunteerBtn.addEventListener('click', () => addVolunteer(event.id));
        deleteBtn.addEventListener('click', () => deleteEvent(event.id));

        return card;
    }

    // Update event statistics
    function updateEventStats(events) {
        const totalEvents = events.length;
        const upcomingEvents = events.filter(event => {
            const eventDate = new Date(event.event_date);
            return eventDate >= new Date() && event.status !== 'cancelled';
        }).length;
        
        // Calculate total volunteers and monthly events
        let totalVolunteers = 0;
        let monthlyEvents = 0;
        
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth();
        const currentYear = currentDate.getFullYear();
        
        events.forEach(event => {
            totalVolunteers += event.volunteer_count || 0;
            
            const eventDate = new Date(event.event_date);
            if (eventDate.getMonth() === currentMonth && eventDate.getFullYear() === currentYear) {
                monthlyEvents++;
            }
        });

        totalEventsEl.textContent = totalEvents;
        upcomingEventsEl.textContent = upcomingEvents;
        totalVolunteersEl.textContent = totalVolunteers;
        monthlyEventsEl.textContent = monthlyEvents;
    }

    // View event details
    async function viewEvent(eventId) {
        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/events/${eventId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.status === 401 || response.status === 403) {
                showError('Please log in to view event details');
                return;
            }
            
            if (!response.ok) {
                throw new Error('Failed to fetch event details');
            }

            const event = await response.json();
            displayEventDetails(event);
            
            // Fetch volunteers for this event
            const volunteersResponse = await fetch(`${API_BASE_URL}/events/${eventId}/volunteers`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (volunteersResponse.status === 401) {
                showError('Please log in to view volunteer details');
                return;
            }
            
            if (!volunteersResponse.ok) {
                throw new Error('Failed to fetch event volunteers');
            }

            const volunteers = await volunteersResponse.json();
            displayEventVolunteers(volunteers);
            
            viewEventModal.classList.add('active');
        } catch (error) {
            console.error('Error viewing event:', error);
            showError('Failed to load event details. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Display event details in the view modal
    function displayEventDetails(event) {
        const eventDate = new Date(event.event_date);
        const formattedDate = eventDate.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        document.getElementById('viewEventTitle').textContent = event.title;
        document.getElementById('viewEventDate').textContent = formattedDate;
        document.getElementById('viewEventLocation').textContent = event.location || 'No location specified';
        document.getElementById('viewEventDescription').textContent = event.description || 'No description available';
        document.getElementById('viewEventCapacity').textContent = event.capacity || 'Unlimited';
        document.getElementById('viewEventStatus').textContent = event.status;
        document.getElementById('viewEventVolunteerCount').textContent = event.volunteer_count || 0;
    }

    // Display volunteers in the event view modal
    function displayEventVolunteers(volunteers) {
        const tableBody = document.getElementById('volunteerTableBody');
        tableBody.innerHTML = '';

        if (volunteers.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" class="text-center">No volunteers found</td></tr>';
            return;
        }

        volunteers.forEach(volunteer => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${volunteer.name}</td>
                <td>${volunteer.email}</td>
                <td>${volunteer.role || 'Participant'}</td>
                <td>${volunteer.hours || 0}</td>
                <td>${volunteer.status}</td>
            `;

            tableBody.appendChild(row);
        });
    }

    // Edit event
    async function editEvent(eventId) {
        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/events/${eventId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem('token');
                window.location.href = 'login.html';
                return;
            }
            
            if (!response.ok) {
                throw new Error('Failed to fetch event details');
            }

            const event = await response.json();
            
            // Populate form with event data
            document.getElementById('eventId').value = event.id;
            document.getElementById('title').value = event.title;
            document.getElementById('description').value = event.description || '';
            document.getElementById('date').value = event.event_date.split('T')[0];
            document.getElementById('location').value = event.location || '';
            document.getElementById('capacity').value = event.capacity || '';
            document.getElementById('status').value = event.status;
            
            // Update modal title
            document.getElementById('modalTitle').textContent = 'Edit Event';
            
            // Show modal
            eventModal.classList.add('active');
        } catch (error) {
            console.error('Error editing event:', error);
            showError('Failed to load event details. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Add volunteer
    function addVolunteer(eventId) {
        // Reset form
        volunteerForm.reset();
        document.getElementById('volunteerEventId').value = eventId;
        
        // Show modal
        volunteerModal.classList.add('active');
    }

    // Delete event
    async function deleteEvent(eventId) {
        if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
            return;
        }

        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/events/${eventId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to delete event');
            }

            // Refresh events list
            fetchEvents();
            showSuccess('Event deleted successfully');
        } catch (error) {
            console.error('Error deleting event:', error);
            showError('Failed to delete event. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Filter and sort events
    function filterAndSortEvents(events) {
        let filteredEvents = [...events];
        
        // Apply search filter
        const searchTerm = searchInput.value.toLowerCase();
        if (searchTerm) {
            filteredEvents = filteredEvents.filter(event => 
                event.title.toLowerCase().includes(searchTerm) ||
                (event.description && event.description.toLowerCase().includes(searchTerm)) ||
                (event.location && event.location.toLowerCase().includes(searchTerm))
            );
        }
        
        // Apply status filter
        const statusValue = statusFilter.value;
        if (statusValue !== 'all') {
            filteredEvents = filteredEvents.filter(event => event.status === statusValue);
        }
        
        // Apply sorting
        const sortValue = sortBy.value;
        filteredEvents.sort((a, b) => {
            if (sortValue === 'title') {
                return a.title.localeCompare(b.title);
            } else if (sortValue === 'date') {
                return new Date(a.event_date) - new Date(b.event_date);
            } else if (sortValue === 'volunteers') {
                return (b.volunteer_count || 0) - (a.volunteer_count || 0);
            } else if (sortValue === 'status') {
                return a.status.localeCompare(b.status);
            }
            return 0;
        });
        
        return filteredEvents;
    }

    // Event form submission
    if (eventForm) {
        eventForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            if (!token) {
                showError('Please log in to create events');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
                return;
            }

            try {
                showLoading();
                
                const formData = new FormData(eventForm);
                const eventData = {
                    title: formData.get('title'),
                    description: formData.get('description'),
                    date: formData.get('date'),
                    location: formData.get('location'),
                    status: formData.get('status') || 'upcoming'
                };

                console.log('Sending event data:', eventData);

                // Validate required fields
                if (!eventData.title || !eventData.date) {
                    throw new Error('Title and date are required');
                }

                const response = await fetch(`${API_BASE_URL}/events`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(eventData)
                });
                
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || 'Failed to create event');
                }

                const responseData = await response.json();
                console.log('Event created:', responseData);
                
                // Close modal and refresh events
                if (eventModal) {
                    eventModal.classList.remove('active');
                }
                
                // Reset form
                eventForm.reset();
                
                // Refresh events list
                await fetchEvents();
                
                showSuccess('Event created successfully');
            } catch (error) {
                console.error('Error creating event:', error);
                showError(error.message || 'Failed to create event. Please try again.');
            } finally {
                hideLoading();
            }
        });
    }

    // Form submission for adding volunteer
    if (volunteerForm) {
        volunteerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const eventId = document.getElementById('volunteerEventId').value;
            const formData = {
                name: document.getElementById('volunteer_name').value,
                email: document.getElementById('volunteer_email').value,
                phone: document.getElementById('volunteer_phone').value || '',
                role: document.getElementById('volunteer_role').value,
                hours: parseFloat(document.getElementById('volunteer_hours').value) || 0,
                status: document.getElementById('volunteer_status').value,
                notes: document.getElementById('volunteer_notes').value || ''
            };
            
            try {
                showLoading();
                
                const response = await fetch(`${API_BASE_URL}/events/${eventId}/volunteers`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(formData)
                });
                
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || 'Failed to save volunteer');
                }
                
                // Close modal and refresh events
                volunteerModal.classList.remove('active');
                fetchEvents();
                
                showSuccess('Volunteer added successfully');
            } catch (error) {
                console.error('Error saving volunteer:', error);
                showError(error.message || 'Failed to save volunteer. Please try again later.');
            } finally {
                hideLoading();
            }
        });
    }

    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === eventModal) {
            eventModal.classList.remove('active');
        }
        if (e.target === viewEventModal) {
            viewEventModal.classList.remove('active');
        }
        if (e.target === volunteerModal) {
            volunteerModal.classList.remove('active');
        }
    });

    // Search and filter events
    searchInput.addEventListener('input', () => {
        fetchEvents();
    });

    statusFilter.addEventListener('change', () => {
        fetchEvents();
    });

    sortBy.addEventListener('change', () => {
        fetchEvents();
    });

    // Add event button click handler
    if (addEventBtn) {
        addEventBtn.addEventListener('click', () => {
            if (!token) {
                showError('Please log in to add events');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
                return;
            }

            // Reset form
            if (eventForm) {
                eventForm.reset();
                const eventIdInput = eventForm.querySelector('input[name="id"]');
                if (eventIdInput) {
                    eventIdInput.value = '';
                }

                // Set default date to today
                const today = new Date();
                const formattedDate = today.toISOString().split('T')[0];
                document.getElementById('date').value = formattedDate;
            }
            
            // Show modal
            if (eventModal) {
                eventModal.classList.add('active');
            }
        });
    }

    // Close modal buttons
    if (closeButtons) {
        closeButtons.forEach(button => {
            button.addEventListener('click', () => {
                if (eventModal) eventModal.classList.remove('active');
                if (viewEventModal) viewEventModal.classList.remove('active');
                if (volunteerModal) volunteerModal.classList.remove('active');
            });
        });
    }

    // Utility functions
    function showLoading() {
        if (loadingSpinner) {
            loadingSpinner.style.display = 'flex';
        }
    }

    function hideLoading() {
        if (loadingSpinner) {
            loadingSpinner.style.display = 'none';
        }
    }

    function showError(message) {
        // Create and show a toast notification
        const toast = document.createElement('div');
        toast.className = 'toast error';
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-exclamation-circle"></i>
                <span>${message}</span>
            </div>
        `;
        document.body.appendChild(toast);
        
        // Remove the toast after 5 seconds
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }

    function showSuccess(message) {
        // Create and show a toast notification
        const toast = document.createElement('div');
        toast.className = 'toast success';
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-check-circle"></i>
                <span>${message}</span>
            </div>
        `;
        document.body.appendChild(toast);
        
        // Remove the toast after 5 seconds
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }

    // Add styles for toast notifications
    const style = document.createElement('style');
    style.textContent = `
        .toast {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 4px;
            z-index: 9999;
            animation: slideIn 0.3s ease-in-out;
        }
        
        .toast.error {
            background-color: #f44336;
            color: white;
        }
        
        .toast.success {
            background-color: #4caf50;
            color: white;
        }
        
        .toast-content {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    `;
    document.head.appendChild(style);

    // Initial load
    await fetchEvents();
}); 