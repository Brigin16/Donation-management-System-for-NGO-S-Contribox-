document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // DOM Elements
    const campaignStats = document.querySelector('.campaign-stats');
    const donorStats = document.querySelector('.donor-stats');
    const volunteerStats = document.querySelector('.volunteer-stats');
    const eventStats = document.querySelector('.event-stats');
    const recentCampaigns = document.querySelector('.recent-campaigns');
    const recentDonations = document.querySelector('.recent-donations');
    const upcomingEvents = document.querySelector('.upcoming-events');
    const loadingSpinner = document.querySelector('.loading-spinner');

    // API Base URL
    const API_BASE_URL = 'http://localhost:3000/api';

    // Fetch and display dashboard data
    async function fetchDashboardData() {
        try {
            showLoading();
            
            // Check if token exists
            if (!token) {
                localStorage.removeItem('token');
                window.location.href = 'login.html';
                return;
            }
            
            // Fetch all required data in parallel
            const [
                campaignsResponse,
                donorsResponse,
                volunteersResponse,
                eventsResponse,
                donationsResponse
            ] = await Promise.all([
                fetch(`${API_BASE_URL}/campaigns`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                fetch(`${API_BASE_URL}/donors`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                fetch(`${API_BASE_URL}/volunteers`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                fetch(`${API_BASE_URL}/events`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                fetch(`${API_BASE_URL}/donations`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                })
            ]);

            // Check for authentication errors
            if (campaignsResponse.status === 401 || campaignsResponse.status === 403 ||
                donorsResponse.status === 401 || donorsResponse.status === 403 ||
                volunteersResponse.status === 401 || volunteersResponse.status === 403 ||
                eventsResponse.status === 401 || eventsResponse.status === 403 ||
                donationsResponse.status === 401 || donationsResponse.status === 403) {
                localStorage.removeItem('token');
                window.location.href = 'login.html';
                return;
            }

            // Parse all responses
            const campaigns = await campaignsResponse.json();
            const donors = await donorsResponse.json();
            const volunteers = await volunteersResponse.json();
            const events = await eventsResponse.json();
            const donations = await donationsResponse.json();

            // Update all dashboard sections
            updateCampaignStats(campaigns);
            updateDonorStats(donors);
            updateVolunteerStats(volunteers);
            updateEventStats(events);
            displayRecentCampaigns(campaigns);
            displayRecentDonations(donations);
            displayUpcomingEvents(events);

        } catch (error) {
            console.error('Error fetching dashboard data:', error);
            showError('Failed to load dashboard data. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Update campaign statistics
    function updateCampaignStats(campaigns) {
        const totalCampaigns = campaigns.length;
        const activeCampaigns = campaigns.filter(campaign => campaign.status === 'active').length;
        const completedCampaigns = campaigns.filter(campaign => campaign.status === 'completed').length;
        
        // Calculate total donations and success rate
        let totalDonations = 0;
        let successfulCampaigns = 0;
        
        campaigns.forEach(campaign => {
            totalDonations += campaign.total_donations || 0;
            if (campaign.status === 'completed' && 
                (campaign.total_donations || 0) >= (campaign.goal_amount || 0)) {
                successfulCampaigns++;
            }
        });

        const successRate = totalCampaigns > 0 
            ? Math.round((successfulCampaigns / totalCampaigns) * 100) 
            : 0;

        // Update DOM elements
        campaignStats.innerHTML = `
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-bullhorn"></i>
                </div>
                <div class="stat-info">
                    <h3>${totalCampaigns}</h3>
                    <p>Total Campaigns</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-play-circle"></i>
                </div>
                <div class="stat-info">
                    <h3>${activeCampaigns}</h3>
                    <p>Active Campaigns</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-check-circle"></i>
                </div>
                <div class="stat-info">
                    <h3>${completedCampaigns}</h3>
                    <p>Completed Campaigns</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-chart-line"></i>
                </div>
                <div class="stat-info">
                    <h3>${successRate}%</h3>
                    <p>Success Rate</p>
                </div>
            </div>
        `;
    }

    // Update donor statistics
    function updateDonorStats(donors) {
        const totalDonors = donors.length;
        const activeDonors = donors.filter(donor => donor.status === 'active').length;
        const newDonors = donors.filter(donor => {
            const donorDate = new Date(donor.created_at);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return donorDate >= thirtyDaysAgo;
        }).length;
        
        // Calculate total donations
        let totalDonations = 0;
        donors.forEach(donor => {
            totalDonations += donor.total_donations || 0;
        });

        // Update DOM elements
        donorStats.innerHTML = `
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-users"></i>
                </div>
                <div class="stat-info">
                    <h3>${totalDonors}</h3>
                    <p>Total Donors</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-user-check"></i>
                </div>
                <div class="stat-info">
                    <h3>${activeDonors}</h3>
                    <p>Active Donors</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-user-plus"></i>
                </div>
                <div class="stat-info">
                    <h3>${newDonors}</h3>
                    <p>New Donors (30 days)</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-hand-holding-usd"></i>
                </div>
                <div class="stat-info">
                    <h3>${formatCurrency(totalDonations)}</h3>
                    <p>Total Donations</p>
                </div>
            </div>
        `;
    }

    // Update volunteer statistics
    function updateVolunteerStats(volunteers) {
        const totalVolunteers = volunteers.length;
        const activeVolunteers = volunteers.filter(volunteer => volunteer.status === 'active').length;
        
        // Calculate total hours and events
        let totalHours = 0;
        let totalEvents = 0;
        
        volunteers.forEach(volunteer => {
            totalHours += volunteer.total_hours || 0;
            totalEvents += volunteer.event_count || 0;
        });

        // Update DOM elements
        volunteerStats.innerHTML = `
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-users"></i>
                </div>
                <div class="stat-info">
                    <h3>${totalVolunteers}</h3>
                    <p>Total Volunteers</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-user-check"></i>
                </div>
                <div class="stat-info">
                    <h3>${activeVolunteers}</h3>
                    <p>Active Volunteers</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-clock"></i>
                </div>
                <div class="stat-info">
                    <h3>${totalHours}</h3>
                    <p>Total Hours</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-calendar-check"></i>
                </div>
                <div class="stat-info">
                    <h3>${totalEvents}</h3>
                    <p>Total Events</p>
                </div>
            </div>
        `;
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

        // Update DOM elements
        eventStats.innerHTML = `
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-calendar-alt"></i>
                </div>
                <div class="stat-info">
                    <h3>${totalEvents}</h3>
                    <p>Total Events</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-calendar-plus"></i>
                </div>
                <div class="stat-info">
                    <h3>${upcomingEvents}</h3>
                    <p>Upcoming Events</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-users"></i>
                </div>
                <div class="stat-info">
                    <h3>${totalVolunteers}</h3>
                    <p>Total Volunteers</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-calendar-week"></i>
                </div>
                <div class="stat-info">
                    <h3>${monthlyEvents}</h3>
                    <p>Monthly Events</p>
                </div>
            </div>
        `;
    }

    // Display recent campaigns
    function displayRecentCampaigns(campaigns) {
        // Sort campaigns by creation date (newest first)
        const sortedCampaigns = [...campaigns].sort((a, b) => 
            new Date(b.created_at) - new Date(a.created_at)
        ).slice(0, 5); // Get only the 5 most recent campaigns

        if (sortedCampaigns.length === 0) {
            recentCampaigns.innerHTML = '<p class="no-data">No campaigns found</p>';
            return;
        }

        let campaignsHTML = '';
        sortedCampaigns.forEach(campaign => {
            const progress = campaign.goal_amount > 0 
                ? Math.round((campaign.total_donations / campaign.goal_amount) * 100) 
                : 0;

            campaignsHTML += `
                <div class="recent-item">
                    <div class="recent-item-header">
                        <h4>${campaign.title}</h4>
                        <span class="status ${campaign.status}">${campaign.status}</span>
                    </div>
                    <div class="recent-item-body">
                        <div class="progress-bar">
                            <div class="progress" style="width: ${progress}%"></div>
                        </div>
                        <div class="progress-info">
                            <span>${formatCurrency(campaign.total_donations)} raised</span>
                            <span>${progress}% of ${formatCurrency(campaign.goal_amount)} goal</span>
                        </div>
                    </div>
                    <div class="recent-item-footer">
                        <span>Created: ${formatDate(campaign.created_at)}</span>
                        <a href="campaign.html?id=${campaign.id}" class="btn btn-sm btn-primary">View Details</a>
                    </div>
                </div>
            `;
        });

        recentCampaigns.innerHTML = campaignsHTML;
    }

    // Display recent donations
    function displayRecentDonations(donations) {
        // Sort donations by date (newest first)
        const sortedDonations = [...donations].sort((a, b) => 
            new Date(b.donation_date) - new Date(a.donation_date)
        ).slice(0, 5); // Get only the 5 most recent donations

        if (sortedDonations.length === 0) {
            recentDonations.innerHTML = '<p class="no-data">No donations found</p>';
            return;
        }

        let donationsHTML = '';
        sortedDonations.forEach(donation => {
            donationsHTML += `
                <div class="recent-item">
                    <div class="recent-item-header">
                        <h4>${donation.donor_name || 'Anonymous'}</h4>
                        <span class="status ${donation.status}">${donation.status}</span>
                    </div>
                    <div class="recent-item-body">
                        <p>${donation.campaign_title || 'General Donation'}</p>
                        <p class="donation-amount">${formatCurrency(donation.amount)}</p>
                    </div>
                    <div class="recent-item-footer">
                        <span>Date: ${formatDate(donation.donation_date)}</span>
                        <a href="donor.html?id=${donation.donor_id}" class="btn btn-sm btn-primary">View Donor</a>
                    </div>
                </div>
            `;
        });

        recentDonations.innerHTML = donationsHTML;
    }

    // Display upcoming events
    function displayUpcomingEvents(events) {
        // Filter upcoming events and sort by date (soonest first)
        const upcomingEventsList = events
            .filter(event => {
                const eventDate = new Date(event.event_date);
                return eventDate >= new Date() && event.status !== 'cancelled';
            })
            .sort((a, b) => new Date(a.event_date) - new Date(b.event_date))
            .slice(0, 5); // Get only the 5 upcoming events

        if (upcomingEventsList.length === 0) {
            upcomingEvents.innerHTML = '<p class="no-data">No upcoming events found</p>';
            return;
        }

        let eventsHTML = '';
        upcomingEventsList.forEach(event => {
            const eventDate = new Date(event.event_date);
            const formattedDate = eventDate.toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            eventsHTML += `
                <div class="recent-item">
                    <div class="recent-item-header">
                        <h4>${event.title}</h4>
                        <span class="status ${event.status}">${event.status}</span>
                    </div>
                    <div class="recent-item-body">
                        <p><i class="fas fa-calendar"></i> ${formattedDate}</p>
                        <p><i class="fas fa-map-marker-alt"></i> ${event.location || 'No location specified'}</p>
                        <p><i class="fas fa-users"></i> ${event.volunteer_count || 0} volunteers</p>
                    </div>
                    <div class="recent-item-footer">
                        <span>Capacity: ${event.capacity || 'Unlimited'}</span>
                        <button onclick="viewEvent(${event.id})" class="btn btn-sm btn-primary">View Details</button>
                    </div>
                </div>
            `;
        });

        upcomingEvents.innerHTML = eventsHTML;
    }

    // Utility functions
    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    function formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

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

    // Initial load
    fetchDashboardData();
}); 