document.addEventListener('DOMContentLoaded', () => {
    // API Base URL
    const API_BASE_URL = 'http://localhost:3002/api';

    // DOM Elements
    const campaignsContainer = document.querySelector('.campaigns-container');
    const addCampaignBtn = document.querySelector('.add-campaign-btn');
    const loadingSpinner = document.querySelector('.loading-spinner');
    const errorMessage = document.querySelector('.error-message');

    // Check authentication
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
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

    // Fetch campaigns
    async function fetchCampaigns() {
        try {
            showLoading();
            
            // Get token from localStorage
            const token = localStorage.getItem('token');
            if (!token) {
                window.location.href = 'login.html';
                return;
            }

            // Add retry logic
            let retries = 3;
            let lastError = null;

            while (retries > 0) {
                try {
                    const response = await fetch(`${API_BASE_URL}/campaigns`, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                            'Accept': 'application/json'
                        }
                    });

                    if (response.status === 401) {
                        // Token is invalid or expired
                        localStorage.removeItem('token');
                        localStorage.removeItem('user');
                        window.location.href = 'login.html';
                        return;
                    }

                    if (!response.ok) {
                        const contentType = response.headers.get('content-type');
                        if (contentType && contentType.includes('application/json')) {
                            const errorData = await response.json();
                            throw new Error(errorData.message || 'Failed to fetch campaigns');
                        } else {
                            const text = await response.text();
                            console.error('Non-JSON response:', text);
                            throw new Error('Server returned an unexpected response');
                        }
                    }

                    const campaigns = await response.json();
                    displayCampaigns(campaigns);
                    return; // Success, exit the retry loop
                } catch (error) {
                    lastError = error;
                    console.error(`Attempt ${4 - retries} failed:`, error);
                    retries--;
                    if (retries > 0) {
                        // Wait 1 second before retrying
                        await new Promise(resolve => setTimeout(resolve, 1000));
                    }
                }
            }

            // If we get here, all retries failed
            throw lastError || new Error('Failed to connect to server after multiple attempts');
        } catch (error) {
            console.error('Error fetching campaigns:', error);
            showError(error.message || 'Failed to load campaigns. Please check if the server is running and try again.');
        } finally {
            hideLoading();
        }
    }

    // Display campaigns
    function displayCampaigns(campaigns) {
        if (!campaignsContainer) return;

        campaignsContainer.innerHTML = '';
        
        if (campaigns.length === 0) {
            campaignsContainer.innerHTML = '<p>No campaigns found.</p>';
            return;
        }

        campaigns.forEach(campaign => {
            const campaignCard = document.createElement('div');
            campaignCard.className = 'campaign-card';
            campaignCard.innerHTML = `
                <h3>${campaign.title}</h3>
                <p>${campaign.description || 'No description available'}</p>
                <div class="campaign-details">
                    <span>Goal: $${campaign.goal_amount}</span>
                    <span>Start: ${new Date(campaign.start_date).toLocaleDateString()}</span>
                    <span>End: ${new Date(campaign.end_date).toLocaleDateString()}</span>
                    <span class="status ${campaign.status.toLowerCase()}">${campaign.status}</span>
                </div>
                <div class="campaign-actions">
                    <button class="btn btn-edit" onclick="editCampaign(${campaign.id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-delete" onclick="deleteCampaign(${campaign.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            `;
            campaignsContainer.appendChild(campaignCard);
        });
    }

    // Add campaign button click handler
    if (addCampaignBtn) {
        addCampaignBtn.addEventListener('click', () => {
            window.location.href = 'add-campaign.html';
        });
    }

    // Delete campaign function
    window.deleteCampaign = async function(id) {
        if (!confirm('Are you sure you want to delete this campaign?')) {
            return;
        }

        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/campaigns/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to delete campaign');
            }

            showSuccess('Campaign deleted successfully');
            fetchCampaigns(); // Refresh the list
        } catch (error) {
            console.error('Error deleting campaign:', error);
            showError('Failed to delete campaign');
        } finally {
            hideLoading();
        }
    };

    // Edit campaign function
    window.editCampaign = function(id) {
        window.location.href = `edit-campaign.html?id=${id}`;
    };

    // Initial fetch
    fetchCampaigns();
}); 