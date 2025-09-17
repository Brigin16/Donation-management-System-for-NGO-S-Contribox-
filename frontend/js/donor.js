document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // DOM Elements
    const donorGrid = document.querySelector('.donor-grid');
    const addDonorBtn = document.getElementById('addDonorBtn');
    const donorModal = document.getElementById('donorModal');
    const viewDonorModal = document.getElementById('viewDonorModal');
    const donationModal = document.getElementById('donationModal');
    const donorForm = document.getElementById('donorForm');
    const donationForm = document.getElementById('donationForm');
    const searchInput = document.getElementById('searchInput');
    const typeFilter = document.getElementById('typeFilter');
    const sortFilter = document.getElementById('sortFilter');
    const closeButtons = document.querySelectorAll('.close-modal');
    const loadingSpinner = document.querySelector('.loading-spinner');

    // Donor Statistics
    const totalDonorsEl = document.getElementById('totalDonors');
    const activeDonorsEl = document.getElementById('activeDonors');
    const totalDonationsEl = document.getElementById('totalDonations');
    const totalAmountEl = document.getElementById('totalAmount');

    // API Base URL
    const API_BASE_URL = 'http://localhost:3002/api';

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
        alert(message);
    }

    function showSuccess(message) {
        alert(message);
    }

    // Fetch and display donors
    async function fetchDonors() {
        try {
            showLoading();
            console.log('Fetching donors from:', `${API_BASE_URL}/donors`);
            
            const response = await fetch(`${API_BASE_URL}/donors`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                credentials: 'include'
            }).catch(error => {
                console.error('Network error:', error);
                throw new Error('Cannot connect to server. Please make sure the server is running.');
            });
            
            if (!response.ok) {
                if (response.status === 401) {
                    // Token expired or invalid
                    localStorage.removeItem('token');
                    window.location.href = 'login.html';
                    return;
                }
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Server error: ${response.status}`);
            }

            const donors = await response.json();
            console.log('Received donors:', donors);

            if (!Array.isArray(donors)) {
                throw new Error('Invalid response format from server');
            }

            const filteredDonors = filterAndSortDonors(donors);
            displayDonors(filteredDonors);
            updateDonorStats(donors);
        } catch (error) {
            console.error('Error fetching donors:', error);
            showError(error.message || 'Failed to load donors. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Display donors in the grid
    function displayDonors(donors) {
        if (!donorGrid) return;
        
        donorGrid.innerHTML = '';
        
        if (donors.length === 0) {
            donorGrid.innerHTML = '<p class="no-donors">No donors found</p>';
            return;
        }

        donors.forEach(donor => {
            const donorCard = createDonorCard(donor);
            donorGrid.appendChild(donorCard);
        });
    }

    // Create donor card element
    function createDonorCard(donor) {
        const card = document.createElement('div');
        card.className = 'donor-card';
        
        const lastDonationDate = donor.last_donation_date 
            ? new Date(donor.last_donation_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            })
            : 'No donations yet';

        card.innerHTML = `
            <div class="donor-card-header">
                <h3>${donor.name}</h3>
                <span class="status ${donor.status}">${donor.status}</span>
            </div>
            <div class="donor-card-body">
                <div class="donor-info">
                    <p><i class="fas fa-envelope"></i> ${donor.email}</p>
                    <p><i class="fas fa-phone"></i> ${donor.phone || 'No phone number'}</p>
                    <p><i class="fas fa-map-marker-alt"></i> ${donor.address || 'No address'}</p>
                </div>
                <div class="donor-stats">
                    <div class="stat">
                        <span class="stat-label">Total Donations</span>
                        <span class="stat-value">${donor.donation_count || 0}</span>
                    </div>
                    <div class="stat">
                        <span class="stat-label">Total Amount</span>
                        <span class="stat-value">${formatCurrency(donor.total_donated || 0)}</span>
                    </div>
                    <div class="stat">
                        <span class="stat-label">Last Donation</span>
                        <span class="stat-value">${lastDonationDate}</span>
                    </div>
                </div>
            </div>
            <div class="donor-card-footer">
                <div class="donor-actions">
                    <button class="btn btn-primary btn-view" data-id="${donor.id}">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-secondary btn-edit" data-id="${donor.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-success btn-donate" data-id="${donor.id}">
                        <i class="fas fa-hand-holding-heart"></i>
                    </button>
                    <button class="btn btn-danger btn-delete" data-id="${donor.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;

        // Add event listeners to buttons
        const viewBtn = card.querySelector('.btn-view');
        const editBtn = card.querySelector('.btn-edit');
        const donateBtn = card.querySelector('.btn-donate');
        const deleteBtn = card.querySelector('.btn-delete');

        if (viewBtn) viewBtn.addEventListener('click', () => viewDonor(donor.id));
        if (editBtn) editBtn.addEventListener('click', () => editDonor(donor.id));
        if (donateBtn) donateBtn.addEventListener('click', () => addDonation(donor.id));
        if (deleteBtn) deleteBtn.addEventListener('click', () => deleteDonor(donor.id));

        return card;
    }

    // Update donor statistics
    function updateDonorStats(donors) {
        const totalDonors = donors.length;
        const activeDonors = donors.filter(donor => donor.status === 'active').length;
        
        // Calculate total donations and amount
        let totalDonations = 0;
        let totalAmount = 0;
        
        donors.forEach(donor => {
            totalDonations += donor.donation_count || 0;
            totalAmount += donor.total_donated || 0;
        });

        totalDonorsEl.textContent = totalDonors;
        activeDonorsEl.textContent = activeDonors;
        totalDonationsEl.textContent = totalDonations;
        totalAmountEl.textContent = formatCurrency(totalAmount);
    }

    // View donor details
    async function viewDonor(donorId) {
        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/donors/${donorId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch donor details');
            }

            const donor = await response.json();
            displayDonorDetails(donor);
            
            // Fetch donations for this donor
            const donationsResponse = await fetch(`${API_BASE_URL}/donors/${donorId}/donations`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!donationsResponse.ok) {
                throw new Error('Failed to fetch donor donations');
            }

            const donations = await donationsResponse.json();
            displayDonorDonations(donations);
            
            viewDonorModal.classList.add('active');
        } catch (error) {
            console.error('Error viewing donor:', error);
            showError('Failed to load donor details. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Display donor details in the view modal
    function displayDonorDetails(donor) {
        const lastDonationDate = donor.last_donation_date 
            ? new Date(donor.last_donation_date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            })
            : 'No donations yet';

        document.getElementById('viewDonorName').textContent = donor.name;
        document.getElementById('viewDonorEmail').textContent = donor.email;
        document.getElementById('viewDonorPhone').textContent = donor.phone || 'No phone number';
        document.getElementById('viewDonorAddress').textContent = donor.address || 'No address';
        document.getElementById('viewDonorStatus').textContent = donor.status;
        document.getElementById('viewDonorType').textContent = donor.donor_type || 'Regular';
        document.getElementById('viewDonorJoinDate').textContent = new Date(donor.created_at).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        document.getElementById('viewDonorLastDonation').textContent = lastDonationDate;
        document.getElementById('viewDonorTotalDonations').textContent = donor.donation_count || 0;
        document.getElementById('viewDonorTotalAmount').textContent = formatCurrency(donor.total_donated || 0);
    }

    // Display donations in the donor view modal
    function displayDonorDonations(donations) {
        const tableBody = document.getElementById('donationTableBody');
        tableBody.innerHTML = '';

        if (donations.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" class="text-center">No donations found</td></tr>';
            return;
        }

        donations.forEach(donation => {
            const donationDate = new Date(donation.donation_date);
            const formattedDate = donationDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${donation.campaign_title || 'General Donation'}</td>
                <td>${formattedDate}</td>
                <td>${formatCurrency(donation.amount)}</td>
                <td>${donation.payment_method}</td>
                <td>${donation.status}</td>
            `;

            tableBody.appendChild(row);
        });
    }

    // Edit donor
    async function editDonor(donorId) {
        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/donors/${donorId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch donor details');
            }

            const donor = await response.json();
            
            // Populate form with donor data
            document.getElementById('donorId').value = donor.id;
            document.getElementById('name').value = donor.name;
            document.getElementById('email').value = donor.email;
            document.getElementById('phone').value = donor.phone || '';
            document.getElementById('address').value = donor.address || '';
            document.getElementById('donor_type').value = donor.donor_type || 'regular';
            document.getElementById('status').value = donor.status;
            
            // Update modal title
            document.getElementById('modalTitle').textContent = 'Edit Donor';
            
            // Show modal
            donorModal.classList.add('active');
        } catch (error) {
            console.error('Error editing donor:', error);
            showError('Failed to load donor details. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Add donation
    function addDonation(donorId) {
        // Reset form
        donationForm.reset();
        document.getElementById('donationDonorId').value = donorId;
        
        // Show modal
        donationModal.classList.add('active');
    }

    // Delete donor
    async function deleteDonor(donorId) {
        if (!confirm('Are you sure you want to delete this donor? This action cannot be undone.')) {
            return;
        }

        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/donors/${donorId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to delete donor');
            }

            // Refresh donors list
            fetchDonors();
            showSuccess('Donor deleted successfully');
        } catch (error) {
            console.error('Error deleting donor:', error);
            showError('Failed to delete donor. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Filter and sort donors
    function filterAndSortDonors(donors) {
        let filteredDonors = [...donors];
        
        // Apply search filter
        const searchTerm = searchInput.value.toLowerCase();
        if (searchTerm) {
            filteredDonors = filteredDonors.filter(donor => 
                donor.name.toLowerCase().includes(searchTerm) ||
                donor.email.toLowerCase().includes(searchTerm) ||
                (donor.phone && donor.phone.toLowerCase().includes(searchTerm)) ||
                (donor.address && donor.address.toLowerCase().includes(searchTerm))
            );
        }
        
        // Apply type filter
        const typeValue = typeFilter.value;
        if (typeValue !== 'all') {
            filteredDonors = filteredDonors.filter(donor => donor.donor_type === typeValue);
        }
        
        // Apply sorting
        const sortValue = sortFilter.value;
        filteredDonors.sort((a, b) => {
            if (sortValue === 'name') {
                return a.name.localeCompare(b.name);
            } else if (sortValue === 'donations') {
                return (b.donation_count || 0) - (a.donation_count || 0);
            } else if (sortValue === 'amount') {
                return (b.total_donated || 0) - (a.total_donated || 0);
            } else if (sortValue === 'date') {
                return new Date(b.created_at) - new Date(a.created_at);
            }
            return 0;
        });
        
        return filteredDonors;
    }

    // Format currency
    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    }

    // Event Listeners
    if (addDonorBtn) {
        addDonorBtn.addEventListener('click', () => {
            donorForm.reset();
            document.getElementById('donorId').value = '';
            document.getElementById('modalTitle').textContent = 'Add New Donor';
            donorModal.classList.add('active');
        });
    }

    // Close modals
    if (closeButtons) {
        closeButtons.forEach(button => {
            button.addEventListener('click', () => {
                donorModal.classList.remove('active');
                viewDonorModal.classList.remove('active');
                donationModal.classList.remove('active');
            });
        });
    }

    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === donorModal) {
            donorModal.classList.remove('active');
        }
        if (e.target === viewDonorModal) {
            viewDonorModal.classList.remove('active');
        }
        if (e.target === donationModal) {
            donationModal.classList.remove('active');
        }
    });

    // Form submission for adding/editing donor
    if (donorForm) {
        donorForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const donorId = document.getElementById('donorId').value;
            const formData = {
                name: document.getElementById('name').value,
                email: document.getElementById('email').value,
                phone: document.getElementById('phone').value,
                address: document.getElementById('address').value,
                type: document.getElementById('donor_type').value,
                status: document.getElementById('status').value
            };
            
            try {
                const url = donorId 
                    ? `${API_BASE_URL}/donors/${donorId}` 
                    : `${API_BASE_URL}/donors`;
                    
                const method = donorId ? 'PUT' : 'POST';
                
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
                    throw new Error(errorData.message || 'Failed to save donor');
                }
                
                // Close modal and refresh donors
                donorModal.classList.remove('active');
                fetchDonors();
                
                showSuccess(donorId ? 'Donor updated successfully' : 'Donor created successfully');
            } catch (error) {
                console.error('Error saving donor:', error);
                showError(error.message || 'Failed to save donor. Please try again later.');
            }
        });
    }

    // Form submission for adding donation
    donationForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const donorId = document.getElementById('donationDonorId').value;
        const formData = {
            donor_id: donorId,
            campaign_id: document.getElementById('campaign_id').value || null,
            amount: parseFloat(document.getElementById('amount').value) || 0,
            payment_method: document.getElementById('payment_method').value,
            status: document.getElementById('donation_status').value,
            notes: document.getElementById('donation_notes').value || ''
        };
        
        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/donations`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to save donation');
            }
            
            // Close modal and refresh donors
            donationModal.classList.remove('active');
            fetchDonors();
            
            showSuccess('Donation added successfully');
        } catch (error) {
            console.error('Error saving donation:', error);
            showError(error.message || 'Failed to save donation. Please try again later.');
        } finally {
            hideLoading();
        }
    });

    // Search and filter donors
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            fetchDonors();
        });
    }

    if (typeFilter) {
        typeFilter.addEventListener('change', () => {
            fetchDonors();
        });
    }

    if (sortFilter) {
        sortFilter.addEventListener('change', () => {
            fetchDonors();
        });
    }

    // Initial load
    fetchDonors();
}); 