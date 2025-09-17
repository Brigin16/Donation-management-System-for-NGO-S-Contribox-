document.addEventListener('DOMContentLoaded', () => {
    const API_BASE_URL = 'http://localhost:3002/api';
    const form = document.getElementById('editCampaignForm');
    const loadingSpinner = document.querySelector('.loading-spinner');
    const errorMessage = document.querySelector('.error-message');
    const successMessage = document.querySelector('.success-message');

    // Check authentication
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // Get campaign ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const campaignId = urlParams.get('id');

    if (!campaignId) {
        showError('No campaign ID provided');
        return;
    }

    // Show/hide loading spinner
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

    // Show error message
    function showError(message) {
        if (errorMessage) {
            errorMessage.textContent = message;
            errorMessage.style.display = 'block';
            setTimeout(() => {
                errorMessage.style.display = 'none';
            }, 5000);
        }
    }

    // Show success message
    function showSuccess(message) {
        if (successMessage) {
            successMessage.textContent = message;
            successMessage.style.display = 'block';
            setTimeout(() => {
                successMessage.style.display = 'none';
            }, 3000);
        }
    }

    // Fetch campaign details
    async function fetchCampaign() {
        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/campaigns/${campaignId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to fetch campaign');
            }

            const campaign = await response.json();
            populateForm(campaign);
        } catch (error) {
            console.error('Error fetching campaign:', error);
            showError(error.message || 'Failed to load campaign details');
        } finally {
            hideLoading();
        }
    }

    // Populate form with campaign details
    function populateForm(campaign) {
        form.title.value = campaign.title;
        form.description.value = campaign.description || '';
        form.goalAmount.value = campaign.goal_amount;
        form.startDate.value = campaign.start_date;
        form.endDate.value = campaign.end_date;
        form.status.value = campaign.status;
    }

    // Set minimum date for start date and end date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('startDate').min = today;
    document.getElementById('endDate').min = today;

    // Validate end date is after start date
    document.getElementById('startDate').addEventListener('change', function() {
        document.getElementById('endDate').min = this.value;
    });

    // Handle form submission
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            try {
                showLoading();
                
                const formData = {
                    title: form.title.value.trim(),
                    description: form.description.value.trim(),
                    goal_amount: parseFloat(form.goalAmount.value),
                    start_date: form.startDate.value,
                    end_date: form.endDate.value,
                    status: form.status.value || 'active'
                };

                // Validate form data
                if (!formData.title || !formData.goal_amount || !formData.start_date || !formData.end_date) {
                    throw new Error('Please fill in all required fields');
                }

                if (formData.goal_amount <= 0) {
                    throw new Error('Goal amount must be greater than 0');
                }

                if (new Date(formData.end_date) <= new Date(formData.start_date)) {
                    throw new Error('End date must be after start date');
                }

                const response = await fetch(`${API_BASE_URL}/campaigns/${campaignId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(formData)
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Failed to update campaign');
                }

                showSuccess('Campaign updated successfully!');
                
                // Redirect to campaigns page after 1 second
                setTimeout(() => {
                    window.location.href = 'campaigns.html';
                }, 1000);
            } catch (error) {
                console.error('Error updating campaign:', error);
                showError(error.message || 'Failed to update campaign. Please try again.');
            } finally {
                hideLoading();
            }
        });
    }

    // Sidebar toggle functionality
    document.getElementById('toggleBtn').onclick = function() {
        document.getElementById('sidebar').classList.toggle('collapsed');
    };

    // Show user info in sidebar
    const userInfoDiv = document.getElementById('userInfo');
    let user = localStorage.getItem('user');
    if (user) {
        try {
            user = JSON.parse(user);
            userInfoDiv.innerHTML = `
                <div style='font-weight:bold;'>${user.name || user.firstName || ''}</div>
                <div style='font-size:12px;'>${user.email || ''}</div>
            `;
        } catch (e) {
            userInfoDiv.innerHTML = '';
        }
    }

    // Logout functionality
    document.getElementById('logoutBtn').onclick = function(e) {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        window.location.href = 'login.html';
    };

    // Initial fetch
    fetchCampaign();
}); 