document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    // DOM Elements
    const reportTypeSelect = document.getElementById('reportType');
    const dateRangeSelect = document.getElementById('dateRange');
    const customDateRange = document.getElementById('customDateRange');
    const startDate = document.getElementById('startDate');
    const endDate = document.getElementById('endDate');
    const generateReportBtn = document.getElementById('generateReport');
    const reportContent = document.querySelector('.report-content');
    const loadingSpinner = document.querySelector('.loading-spinner');
    const exportBtn = document.getElementById('exportReport');

    // API Base URL
    const API_BASE_URL = 'http://localhost:3000/api';

    // Event Listeners
    reportTypeSelect.addEventListener('change', updateDateRangeOptions);
    dateRangeSelect.addEventListener('change', toggleCustomDateRange);
    generateReportBtn.addEventListener('click', generateReport);
    exportBtn.addEventListener('click', exportReport);

    // Update date range options based on report type
    function updateDateRangeOptions() {
        const reportType = reportTypeSelect.value;
        const dateRangeSelect = document.getElementById('dateRange');
        
        // Reset date range select
        dateRangeSelect.innerHTML = '';
        
        // Add common options
        const commonOptions = [
            { value: 'today', text: 'Today' },
            { value: 'yesterday', text: 'Yesterday' },
            { value: 'last7days', text: 'Last 7 Days' },
            { value: 'last30days', text: 'Last 30 Days' },
            { value: 'thisMonth', text: 'This Month' },
            { value: 'lastMonth', text: 'Last Month' },
            { value: 'thisYear', text: 'This Year' },
            { value: 'custom', text: 'Custom Range' }
        ];

        // Add specific options based on report type
        let options = [...commonOptions];
        
        if (reportType === 'campaign') {
            options = [
                { value: 'all', text: 'All Time' },
                ...commonOptions
            ];
        } else if (reportType === 'donation') {
            options = [
                { value: 'all', text: 'All Time' },
                ...commonOptions,
                { value: 'thisQuarter', text: 'This Quarter' },
                { value: 'lastQuarter', text: 'Last Quarter' }
            ];
        } else if (reportType === 'volunteer') {
            options = [
                { value: 'all', text: 'All Time' },
                ...commonOptions,
                { value: 'thisWeek', text: 'This Week' },
                { value: 'lastWeek', text: 'Last Week' }
            ];
        } else if (reportType === 'event') {
            options = [
                { value: 'all', text: 'All Time' },
                ...commonOptions,
                { value: 'upcoming', text: 'Upcoming Events' },
                { value: 'past', text: 'Past Events' }
            ];
        }

        // Add options to select
        options.forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option.value;
            optionElement.textContent = option.text;
            dateRangeSelect.appendChild(optionElement);
        });

        // Reset custom date range visibility
        toggleCustomDateRange();
    }

    // Toggle custom date range inputs
    function toggleCustomDateRange() {
        const isCustom = dateRangeSelect.value === 'custom';
        customDateRange.style.display = isCustom ? 'flex' : 'none';
        
        if (isCustom) {
            startDate.required = true;
            endDate.required = true;
        } else {
            startDate.required = false;
            endDate.required = false;
        }
    }

    // Generate report based on selected options
    async function generateReport() {
        const reportType = reportTypeSelect.value;
        const dateRange = dateRangeSelect.value;
        
        // Validate custom date range if selected
        if (dateRange === 'custom') {
            if (!startDate.value || !endDate.value) {
                showError('Please select both start and end dates');
                return;
            }
            
            if (new Date(startDate.value) > new Date(endDate.value)) {
                showError('Start date cannot be after end date');
                return;
            }
        }

        try {
            showLoading();
            
            // Build query parameters
            const params = new URLSearchParams();
            params.append('type', reportType);
            params.append('range', dateRange);
            
            if (dateRange === 'custom') {
                params.append('startDate', startDate.value);
                params.append('endDate', endDate.value);
            }

            // Fetch report data
            const response = await fetch(`${API_BASE_URL}/reports?${params.toString()}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to generate report');
            }

            const reportData = await response.json();
            displayReport(reportType, reportData);

        } catch (error) {
            console.error('Error generating report:', error);
            showError('Failed to generate report. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Display report based on type and data
    function displayReport(type, data) {
        let reportHTML = '';
        
        switch (type) {
            case 'campaign':
                reportHTML = generateCampaignReport(data);
                break;
            case 'donation':
                reportHTML = generateDonationReport(data);
                break;
            case 'volunteer':
                reportHTML = generateVolunteerReport(data);
                break;
            case 'event':
                reportHTML = generateEventReport(data);
                break;
            default:
                reportHTML = '<p class="no-data">Invalid report type</p>';
        }

        reportContent.innerHTML = reportHTML;
        exportBtn.style.display = 'block';
    }

    // Generate campaign report HTML
    function generateCampaignReport(data) {
        const { campaigns, summary } = data;
        
        let html = `
            <div class="report-header">
                <h2>Campaign Report</h2>
                <p class="report-summary">
                    Total Campaigns: ${summary.total} | 
                    Active: ${summary.active} | 
                    Completed: ${summary.completed} | 
                    Success Rate: ${summary.successRate}%
                </p>
            </div>
            <div class="report-table-container">
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>Campaign</th>
                            <th>Status</th>
                            <th>Goal</th>
                            <th>Raised</th>
                            <th>Progress</th>
                            <th>Start Date</th>
                            <th>End Date</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        campaigns.forEach(campaign => {
            const progress = campaign.goal_amount > 0 
                ? Math.round((campaign.total_donations / campaign.goal_amount) * 100) 
                : 0;

            html += `
                <tr>
                    <td>${campaign.title}</td>
                    <td><span class="status ${campaign.status}">${campaign.status}</span></td>
                    <td>${formatCurrency(campaign.goal_amount)}</td>
                    <td>${formatCurrency(campaign.total_donations)}</td>
                    <td>
                        <div class="progress-bar">
                            <div class="progress" style="width: ${progress}%"></div>
                        </div>
                        <span>${progress}%</span>
                    </td>
                    <td>${formatDate(campaign.start_date)}</td>
                    <td>${formatDate(campaign.end_date)}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        `;

        return html;
    }

    // Generate donation report HTML
    function generateDonationReport(data) {
        const { donations, summary } = data;
        
        let html = `
            <div class="report-header">
                <h2>Donation Report</h2>
                <p class="report-summary">
                    Total Donations: ${summary.total} | 
                    Total Amount: ${formatCurrency(summary.totalAmount)} | 
                    Average Donation: ${formatCurrency(summary.averageAmount)} | 
                    Top Donor: ${summary.topDonor}
                </p>
            </div>
            <div class="report-table-container">
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Donor</th>
                            <th>Campaign</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Payment Method</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        donations.forEach(donation => {
            html += `
                <tr>
                    <td>${formatDate(donation.donation_date)}</td>
                    <td>${donation.donor_name || 'Anonymous'}</td>
                    <td>${donation.campaign_title || 'General Donation'}</td>
                    <td>${formatCurrency(donation.amount)}</td>
                    <td><span class="status ${donation.status}">${donation.status}</span></td>
                    <td>${donation.payment_method}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        `;

        return html;
    }

    // Generate volunteer report HTML
    function generateVolunteerReport(data) {
        const { volunteers, summary } = data;
        
        let html = `
            <div class="report-header">
                <h2>Volunteer Report</h2>
                <p class="report-summary">
                    Total Volunteers: ${summary.total} | 
                    Active Volunteers: ${summary.active} | 
                    Total Hours: ${summary.totalHours} | 
                    Events Participated: ${summary.totalEvents}
                </p>
            </div>
            <div class="report-table-container">
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Status</th>
                            <th>Total Hours</th>
                            <th>Events</th>
                            <th>Skills</th>
                            <th>Last Active</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        volunteers.forEach(volunteer => {
            html += `
                <tr>
                    <td>${volunteer.name}</td>
                    <td><span class="status ${volunteer.status}">${volunteer.status}</span></td>
                    <td>${volunteer.total_hours || 0}</td>
                    <td>${volunteer.event_count || 0}</td>
                    <td>${volunteer.skills?.join(', ') || 'None'}</td>
                    <td>${formatDate(volunteer.last_active)}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        `;

        return html;
    }

    // Generate event report HTML
    function generateEventReport(data) {
        const { events, summary } = data;
        
        let html = `
            <div class="report-header">
                <h2>Event Report</h2>
                <p class="report-summary">
                    Total Events: ${summary.total} | 
                    Upcoming Events: ${summary.upcoming} | 
                    Total Volunteers: ${summary.totalVolunteers} | 
                    Average Attendance: ${summary.averageAttendance}
                </p>
            </div>
            <div class="report-table-container">
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>Event</th>
                            <th>Date</th>
                            <th>Location</th>
                            <th>Status</th>
                            <th>Volunteers</th>
                            <th>Capacity</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        events.forEach(event => {
            const eventDate = new Date(event.event_date);
            const formattedDate = eventDate.toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            html += `
                <tr>
                    <td>${event.title}</td>
                    <td>${formattedDate}</td>
                    <td>${event.location || 'No location specified'}</td>
                    <td><span class="status ${event.status}">${event.status}</span></td>
                    <td>${event.volunteer_count || 0}</td>
                    <td>${event.capacity || 'Unlimited'}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        `;

        return html;
    }

    // Export report as CSV
    function exportReport() {
        const reportType = reportTypeSelect.value;
        const table = reportContent.querySelector('table');
        
        if (!table) {
            showError('No report data to export');
            return;
        }

        // Get headers
        const headers = Array.from(table.querySelectorAll('th'))
            .map(header => header.textContent.trim());

        // Get rows
        const rows = Array.from(table.querySelectorAll('tbody tr'))
            .map(row => Array.from(row.querySelectorAll('td'))
                .map(cell => cell.textContent.trim()));

        // Combine headers and rows
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');

        // Create download link
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${reportType}_report_${formatDate(new Date())}.csv`;
        link.click();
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

    // Initialize date range options
    updateDateRangeOptions();
}); 