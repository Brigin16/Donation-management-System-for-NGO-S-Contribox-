document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    // DOM Elements
    const volunteerGrid = document.querySelector('.volunteer-grid');
    const addVolunteerBtn = document.querySelector('.add-volunteer-btn');
    const volunteerModal = document.getElementById('volunteerModal');
    const viewVolunteerModal = document.getElementById('viewVolunteerModal');
    const eventModal = document.getElementById('eventModal');
    const volunteerForm = document.getElementById('volunteerForm');
    const eventForm = document.getElementById('eventForm');
    const searchInput = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const sortBy = document.getElementById('sortBy');
    const closeButtons = document.querySelectorAll('.close-modal');
    const loadingSpinner = document.querySelector('.loading-spinner');

    // Volunteer Statistics
    const totalVolunteersEl = document.getElementById('totalVolunteers');
    const activeVolunteersEl = document.getElementById('activeVolunteers');
    const totalEventsEl = document.getElementById('totalEvents');
    const totalHoursEl = document.getElementById('totalHours');

    // API Base URL
    const API_BASE_URL = 'http://localhost:3000/api';

    // Fetch and display volunteers
    async function fetchVolunteers() {
        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/volunteers`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch volunteers');
            }

            const volunteers = await response.json();
            const filteredVolunteers = filterAndSortVolunteers(volunteers);
            displayVolunteers(filteredVolunteers);
            updateVolunteerStats(volunteers);
        } catch (error) {
            console.error('Error fetching volunteers:', error);
            showError('Failed to load volunteers. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Display volunteers in the grid
    function displayVolunteers(volunteers) {
        volunteerGrid.innerHTML = '';
        
        if (volunteers.length === 0) {
            volunteerGrid.innerHTML = '<p class="no-volunteers">No volunteers found</p>';
            return;
        }

        volunteers.forEach(volunteer => {
            const volunteerCard = createVolunteerCard(volunteer);
            volunteerGrid.appendChild(volunteerCard);
        });
    }

    // Create volunteer card element
    function createVolunteerCard(volunteer) {
        const card = document.createElement('div');
        card.className = 'volunteer-card';
        
        const lastEventDate = volunteer.last_event_date 
            ? new Date(volunteer.last_event_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            })
            : 'No events yet';

        card.innerHTML = `
            <div class="volunteer-card-header">
                <h3>${volunteer.name}</h3>
                <span class="status ${volunteer.status}">${volunteer.status}</span>
            </div>
            <div class="volunteer-card-body">
                <div class="volunteer-info">
                    <p><i class="fas fa-envelope"></i> ${volunteer.email}</p>
                    <p><i class="fas fa-phone"></i> ${volunteer.phone || 'No phone number'}</p>
                    <p><i class="fas fa-map-marker-alt"></i> ${volunteer.address || 'No address'}</p>
                </div>
                <div class="volunteer-stats">
                    <div class="stat">
                        <span class="stat-label">Events Attended</span>
                        <span class="stat-value">${volunteer.event_count || 0}</span>
                    </div>
                    <div class="stat">
                        <span class="stat-label">Total Hours</span>
                        <span class="stat-value">${volunteer.total_hours || 0}</span>
                    </div>
                    <div class="stat">
                        <span class="stat-label">Last Event</span>
                        <span class="stat-value">${lastEventDate}</span>
                    </div>
                </div>
            </div>
            <div class="volunteer-card-footer">
                <div class="volunteer-actions">
                    <button class="btn btn-primary btn-view" data-id="${volunteer.id}">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-secondary btn-edit" data-id="${volunteer.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-success btn-event" data-id="${volunteer.id}">
                        <i class="fas fa-calendar-plus"></i>
                    </button>
                    <button class="btn btn-danger btn-delete" data-id="${volunteer.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;

        // Add event listeners to buttons
        const viewBtn = card.querySelector('.btn-view');
        const editBtn = card.querySelector('.btn-edit');
        const eventBtn = card.querySelector('.btn-event');
        const deleteBtn = card.querySelector('.btn-delete');

        viewBtn.addEventListener('click', () => viewVolunteer(volunteer.id));
        editBtn.addEventListener('click', () => editVolunteer(volunteer.id));
        eventBtn.addEventListener('click', () => addEvent(volunteer.id));
        deleteBtn.addEventListener('click', () => deleteVolunteer(volunteer.id));

        return card;
    }

    // Update volunteer statistics
    function updateVolunteerStats(volunteers) {
        const totalVolunteers = volunteers.length;
        const activeVolunteers = volunteers.filter(volunteer => volunteer.status === 'active').length;
        
        // Calculate total events and hours
        let totalEvents = 0;
        let totalHours = 0;
        
        volunteers.forEach(volunteer => {
            totalEvents += volunteer.event_count || 0;
            totalHours += volunteer.total_hours || 0;
        });

        totalVolunteersEl.textContent = totalVolunteers;
        activeVolunteersEl.textContent = activeVolunteers;
        totalEventsEl.textContent = totalEvents;
        totalHoursEl.textContent = totalHours;
    }

    // View volunteer details
    async function viewVolunteer(volunteerId) {
        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/volunteers/${volunteerId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch volunteer details');
            }

            const volunteer = await response.json();
            displayVolunteerDetails(volunteer);
            
            // Fetch events for this volunteer
            const eventsResponse = await fetch(`${API_BASE_URL}/volunteers/${volunteerId}/events`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!eventsResponse.ok) {
                throw new Error('Failed to fetch volunteer events');
            }

            const events = await eventsResponse.json();
            displayVolunteerEvents(events);
            
            viewVolunteerModal.classList.add('active');
        } catch (error) {
            console.error('Error viewing volunteer:', error);
            showError('Failed to load volunteer details. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Display volunteer details in the view modal
    function displayVolunteerDetails(volunteer) {
        const lastEventDate = volunteer.last_event_date 
            ? new Date(volunteer.last_event_date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            })
            : 'No events yet';

        document.getElementById('viewVolunteerName').textContent = volunteer.name;
        document.getElementById('viewVolunteerEmail').textContent = volunteer.email;
        document.getElementById('viewVolunteerPhone').textContent = volunteer.phone || 'No phone number';
        document.getElementById('viewVolunteerAddress').textContent = volunteer.address || 'No address';
        document.getElementById('viewVolunteerStatus').textContent = volunteer.status;
        document.getElementById('viewVolunteerSkills').textContent = volunteer.skills || 'No skills listed';
        document.getElementById('viewVolunteerJoinDate').textContent = new Date(volunteer.created_at).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        document.getElementById('viewVolunteerLastEvent').textContent = lastEventDate;
        document.getElementById('viewVolunteerTotalEvents').textContent = volunteer.event_count || 0;
        document.getElementById('viewVolunteerTotalHours').textContent = volunteer.total_hours || 0;
    }

    // Display events in the volunteer view modal
    function displayVolunteerEvents(events) {
        const tableBody = document.getElementById('eventTableBody');
        tableBody.innerHTML = '';

        if (events.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" class="text-center">No events found</td></tr>';
            return;
        }

        events.forEach(event => {
            const eventDate = new Date(event.event_date);
            const formattedDate = eventDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${event.event_title || 'General Event'}</td>
                <td>${formattedDate}</td>
                <td>${event.hours || 0}</td>
                <td>${event.role || 'Participant'}</td>
                <td>${event.status}</td>
            `;

            tableBody.appendChild(row);
        });
    }

    // Edit volunteer
    async function editVolunteer(volunteerId) {
        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/volunteers/${volunteerId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch volunteer details');
            }

            const volunteer = await response.json();
            
            // Populate form with volunteer data
            document.getElementById('volunteerId').value = volunteer.id;
            document.getElementById('name').value = volunteer.name;
            document.getElementById('email').value = volunteer.email;
            document.getElementById('phone').value = volunteer.phone || '';
            document.getElementById('address').value = volunteer.address || '';
            document.getElementById('skills').value = volunteer.skills || '';
            document.getElementById('status').value = volunteer.status;
            
            // Update modal title
            document.getElementById('modalTitle').textContent = 'Edit Volunteer';
            
            // Show modal
            volunteerModal.classList.add('active');
        } catch (error) {
            console.error('Error editing volunteer:', error);
            showError('Failed to load volunteer details. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Add event
    function addEvent(volunteerId) {
        // Reset form
        eventForm.reset();
        document.getElementById('eventVolunteerId').value = volunteerId;
        
        // Show modal
        eventModal.classList.add('active');
    }

    // Delete volunteer
    async function deleteVolunteer(volunteerId) {
        if (!confirm('Are you sure you want to delete this volunteer? This action cannot be undone.')) {
            return;
        }

        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/volunteers/${volunteerId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to delete volunteer');
            }

            // Refresh volunteers list
            fetchVolunteers();
            showSuccess('Volunteer deleted successfully');
        } catch (error) {
            console.error('Error deleting volunteer:', error);
            showError('Failed to delete volunteer. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Filter and sort volunteers
    function filterAndSortVolunteers(volunteers) {
        let filteredVolunteers = [...volunteers];
        
        // Apply search filter
        const searchTerm = searchInput.value.toLowerCase();
        if (searchTerm) {
            filteredVolunteers = filteredVolunteers.filter(volunteer => 
                volunteer.name.toLowerCase().includes(searchTerm) ||
                volunteer.email.toLowerCase().includes(searchTerm) ||
                (volunteer.phone && volunteer.phone.toLowerCase().includes(searchTerm)) ||
                (volunteer.address && volunteer.address.toLowerCase().includes(searchTerm)) ||
                (volunteer.skills && volunteer.skills.toLowerCase().includes(searchTerm))
            );
        }
        
        // Apply status filter
        const statusValue = statusFilter.value;
        if (statusValue !== 'all') {
            filteredVolunteers = filteredVolunteers.filter(volunteer => volunteer.status === statusValue);
        }
        
        // Apply sorting
        const sortValue = sortBy.value;
        filteredVolunteers.sort((a, b) => {
            if (sortValue === 'name') {
                return a.name.localeCompare(b.name);
            } else if (sortValue === 'events') {
                return (b.event_count || 0) - (a.event_count || 0);
            } else if (sortValue === 'hours') {
                return (b.total_hours || 0) - (a.total_hours || 0);
            } else if (sortValue === 'date') {
                return new Date(b.created_at) - new Date(a.created_at);
            }
            return 0;
        });
        
        return filteredVolunteers;
    }

    // Event Listeners
    addVolunteerBtn.addEventListener('click', () => {
        // Reset form
        volunteerForm.reset();
        document.getElementById('volunteerId').value = '';
        document.getElementById('modalTitle').textContent = 'Add New Volunteer';
        
        // Show modal
        volunteerModal.classList.add('active');
    });

    // Form submission for adding/editing volunteer
    volunteerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const volunteerId = document.getElementById('volunteerId').value;
        const formData = {
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            address: document.getElementById('address').value,
            skills: document.getElementById('skills').value,
            status: document.getElementById('status').value
        };
        
        try {
            showLoading();
            
            const url = volunteerId 
                ? `${API_BASE_URL}/volunteers/${volunteerId}` 
                : `${API_BASE_URL}/volunteers`;
                
            const method = volunteerId ? 'PUT' : 'POST';
            
            const response = await fetch(url, {
                method,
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
            
            // Close modal and refresh volunteers
            volunteerModal.classList.remove('active');
            fetchVolunteers();
            
            showSuccess(volunteerId ? 'Volunteer updated successfully' : 'Volunteer created successfully');
        } catch (error) {
            console.error('Error saving volunteer:', error);
            showError(error.message || 'Failed to save volunteer. Please try again later.');
        } finally {
            hideLoading();
        }
    });

    // Form submission for adding event
    eventForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const volunteerId = document.getElementById('eventVolunteerId').value;
        const formData = {
            volunteer_id: volunteerId,
            event_id: document.getElementById('event_id').value || null,
            event_date: document.getElementById('event_date').value,
            hours: parseFloat(document.getElementById('hours').value) || 0,
            role: document.getElementById('role').value,
            status: document.getElementById('event_status').value,
            notes: document.getElementById('event_notes').value || ''
        };
        
        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/volunteer-events`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to save event');
            }
            
            // Close modal and refresh volunteers
            eventModal.classList.remove('active');
            fetchVolunteers();
            
            showSuccess('Event added successfully');
        } catch (error) {
            console.error('Error saving event:', error);
            showError(error.message || 'Failed to save event. Please try again later.');
        } finally {
            hideLoading();
        }
    });

    // Close modals
    closeButtons.forEach(button => {
        button.addEventListener('click', () => {
            volunteerModal.classList.remove('active');
            viewVolunteerModal.classList.remove('active');
            eventModal.classList.remove('active');
        });
    });

    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === volunteerModal) {
            volunteerModal.classList.remove('active');
        }
        if (e.target === viewVolunteerModal) {
            viewVolunteerModal.classList.remove('active');
        }
        if (e.target === eventModal) {
            eventModal.classList.remove('active');
        }
    });

    // Search and filter volunteers
    searchInput.addEventListener('input', () => {
        fetchVolunteers();
    });

    statusFilter.addEventListener('change', () => {
        fetchVolunteers();
    });

    sortBy.addEventListener('change', () => {
        fetchVolunteers();
    });

    // Utility functions
    function showLoading() {
        loadingSpinner.style.display = 'block';
    }

    function hideLoading() {
        loadingSpinner.style.display = 'none';
    }

    function showError(message) {
        // You can implement a toast or alert system here
        alert(message);
    }

    function showSuccess(message) {
        // You can implement a toast or alert system here
        alert(message);
    }

    // Initial load
    fetchVolunteers();
}); 
}); 