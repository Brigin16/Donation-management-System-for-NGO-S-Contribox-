document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    // Get user data safely
    const userData = localStorage.getItem('user') || sessionStorage.getItem('user');
    const user = userData ? JSON.parse(userData) : null;
    if (!user) {
        console.error('User data not found');
        window.location.href = 'index.html';
        return;
    }

    // DOM Elements
    const campaignGrid = document.getElementById('campaignGrid');
    const addBtn = document.querySelector('.add-btn');
    const campaignModal = document.getElementById('campaignModal');
    const campaignForm = document.getElementById('campaignForm');
    const searchInput = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const typeFilter = document.getElementById('typeFilter');
    const dateFilter = document.getElementById('dateFilter');
    const sortBy = document.getElementById('sortBy');
    const totalCampaignsEl = document.getElementById('totalCampaigns');
    const activeCampaignsEl = document.getElementById('activeCampaigns');
    const totalDonationsEl = document.getElementById('totalDonations');
    const totalAmountEl = document.getElementById('totalAmount');
    const closeModalBtn = document.getElementById('closeModal');
    const cancelBtn = document.getElementById('cancelBtn');

    // API Base URL
    const API_BASE_URL = 'http://localhost:3002/api';

    let campaigns = [];

    // Fetch campaigns from backend
    function fetchCampaigns() {
        fetch(`${API_BASE_URL}/campaigns`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => {
            if (!response.ok) {
                if (response.status === 401) {
                    // Token expired or invalid
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    sessionStorage.removeItem('token');
                    sessionStorage.removeItem('user');
                    window.location.href = 'index.html';
                    return;
                }
                throw new Error('Error fetching campaigns');
            }
            return response.json();
        })
        .then(data => {
            campaigns = data;
            renderCampaigns();
        })
        .catch(error => {
            console.error('Error fetching campaigns:', error);
            campaignGrid.innerHTML = '<div class="error-message">Error loading campaigns. Please try again later.</div>';
        });
    }

    // Modal open/close
    if (addBtn && campaignModal) {
        addBtn.addEventListener('click', () => {
            campaignForm.reset();
            campaignModal.style.display = 'block';
        });
    }

    const closeModal = () => {
        campaignModal.style.display = 'none';
        campaignForm.reset();
    };

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', closeModal);
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeModal);
    }

    window.onclick = function(event) {
        if (event.target === campaignModal) {
            closeModal();
        }
    };

    // Add campaign
    if (campaignForm) {
        campaignForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Helper to ensure date is in YYYY-MM-DD
            function toISODate(dateStr) {
                if (!dateStr) return '';
                // If already in YYYY-MM-DD, return as is
                if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
                // Try to parse DD-MM-YYYY or MM-DD-YYYY
                const parts = dateStr.split('-');
                if (parts.length === 3) {
                    // If first part is 4 digits, assume YYYY-MM-DD
                    if (parts[0].length === 4) return dateStr;
                    // Otherwise, assume DD-MM-YYYY
                    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                }
                return dateStr;
            }
            
            const formData = {
                title: document.getElementById('title').value,
                description: document.getElementById('description').value,
                goal_amount: parseFloat(document.getElementById('goal_amount').value),
                start_date: toISODate(document.getElementById('start_date').value),
                end_date: toISODate(document.getElementById('end_date').value),
                status: 'active',
                type: 'fundraising',
                organizer_name: user.name || 'Anonymous'
            };

            // Send to backend
            fetch(`${API_BASE_URL}/campaigns`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            })
            .then(response => {
                if (!response.ok) {
                    if (response.status === 401) {
                        localStorage.removeItem('token');
                        localStorage.removeItem('user');
                        sessionStorage.removeItem('token');
                        sessionStorage.removeItem('user');
                        window.location.href = 'index.html';
                        return;
                    }
                    return response.json().then(err => {
                        throw new Error(err.message || 'Error saving campaign');
                    });
                }
                return response.json();
            })
            .then(data => {
                closeModal();
                fetchCampaigns();
                // Show success message
                const successMessage = document.createElement('div');
                successMessage.className = 'success-message';
                successMessage.textContent = 'Campaign saved successfully!';
                document.body.appendChild(successMessage);
                setTimeout(() => successMessage.remove(), 3000);
            })
            .catch(error => {
                console.error('Error saving campaign:', error);
                // Show error message
                const errorMessage = document.createElement('div');
                errorMessage.className = 'error-message';
                errorMessage.textContent = error.message || 'Error saving campaign. Please try again.';
                document.body.appendChild(errorMessage);
                setTimeout(() => errorMessage.remove(), 3000);
            });
        });
    }

    // Filtering
    [searchInput, statusFilter, typeFilter, dateFilter, sortBy].forEach(el => {
        if (el) el.addEventListener('change', renderCampaigns);
        if (el && el.tagName === 'INPUT') el.addEventListener('input', renderCampaigns);
    });

    function renderCampaigns() {
        let filtered = [...campaigns];
        const search = searchInput ? searchInput.value.toLowerCase() : '';
        const status = statusFilter ? statusFilter.value : 'all';
        const type = typeFilter ? typeFilter.value : 'all';
        
        if (search) filtered = filtered.filter(c => c.title.toLowerCase().includes(search));
        if (status !== 'all') filtered = filtered.filter(c => c.status === status);
        if (type !== 'all') filtered = filtered.filter(c => c.type === type);
        
        campaignGrid.innerHTML = '';
        if (filtered.length === 0) {
            campaignGrid.innerHTML = '<div>No campaigns found.</div>';
        } else {
            filtered.forEach(campaign => {
                const card = document.createElement('div');
                card.className = 'campaign-card';
                card.innerHTML = `
                    <div class="campaign-card-header">
                        <h3>${campaign.title}</h3>
                        <span class="status ${campaign.status}">${campaign.status}</span>
                    </div>
                    <div class="campaign-card-body">
                        <p>${campaign.description}</p>
                        <div class="campaign-info">
                            <p><b>Goal:</b> $${campaign.goal_amount}</p>
                            <p><b>Start:</b> ${campaign.start_date}</p>
                            <p><b>End:</b> ${campaign.end_date}</p>
                        </div>
                    </div>
                `;
                campaignGrid.appendChild(card);
            });
        }
        
        // Update stats
        if (totalCampaignsEl) totalCampaignsEl.textContent = campaigns.length;
        if (activeCampaignsEl) activeCampaignsEl.textContent = campaigns.filter(c => c.status === 'active').length;
        if (totalDonationsEl) totalDonationsEl.textContent = campaigns.reduce((a, c) => a + (c.donor_count || 0), 0);
        if (totalAmountEl) totalAmountEl.textContent = '$' + campaigns.reduce((a, c) => a + (c.amount_raised || 0), 0);
    }

    // Initial load
    fetchCampaigns();
}); 