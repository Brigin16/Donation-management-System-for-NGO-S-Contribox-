document.addEventListener('DOMContentLoaded', () => {
    const API_BASE_URL = 'http://localhost:3000/api';
    const donationGrid = document.getElementById('donationGrid');
    const addDonationBtn = document.getElementById('addDonationBtn');
    const donationModal = document.getElementById('donationModal');
    const donationForm = document.getElementById('donationForm');
    const closeBtns = document.querySelectorAll('.close-btn');
    const searchInput = document.getElementById('searchInput');
    const campaignFilter = document.getElementById('campaignFilter');
    const methodFilter = document.getElementById('methodFilter');
    const sortBy = document.getElementById('sortBy');
    const totalDonations = document.getElementById('totalDonations');
    const totalDonors = document.getElementById('totalDonors');
    const donorSelect = document.getElementById('donor');
    const campaignSelect = document.getElementById('campaign');
    const viewDonationModal = document.getElementById('viewDonationModal');
    const viewDonationBody = document.getElementById('viewDonationBody');
    const editDonationBtn = document.getElementById('editDonationBtn');
    const deleteDonationBtn = document.getElementById('deleteDonationBtn');
    const viewCloseBtn = viewDonationModal.querySelector('.close-btn');
    let donations = [];
    let donors = [];
    let campaigns = [];
    let currentViewDonation = null;

    // Fetch all data
    async function fetchData() {
        const [donationRes, donorRes, campaignRes] = await Promise.all([
            fetch(`${API_BASE_URL}/donations`, { headers: authHeader() }),
            fetch(`${API_BASE_URL}/donors`, { headers: authHeader() }),
            fetch(`${API_BASE_URL}/campaigns`, { headers: authHeader() })
        ]);
        donations = await donationRes.json();
        donors = await donorRes.json();
        campaigns = await campaignRes.json();
        renderDonations();
        updateStats();
        populateDropdowns();
    }

    function authHeader() {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        return token ? { 'Authorization': `Bearer ${token}` } : {};
    }

    function renderDonations() {
        let filtered = [...donations];
        const search = searchInput.value.toLowerCase();
        if (search) {
            filtered = filtered.filter(d =>
                d.donor_name?.toLowerCase().includes(search) ||
                d.campaign_name?.toLowerCase().includes(search) ||
                String(d.amount).includes(search)
            );
        }
        if (campaignFilter.value) {
            filtered = filtered.filter(d => d.campaign_id == campaignFilter.value);
        }
        if (methodFilter.value) {
            filtered = filtered.filter(d => d.payment_method === methodFilter.value);
        }
        if (sortBy.value === 'amount') {
            filtered.sort((a, b) => b.amount - a.amount);
        } else {
            filtered.sort((a, b) => new Date(b.donation_date) - new Date(a.donation_date));
        }
        donationGrid.innerHTML = filtered.length ? filtered.map(donationCard).join('') : '<div>No donations found.</div>';
    }

    function donationCard(d) {
        return `<div class="donation-card">
            <div><b>${d.donor_name || ''}</b> donated <b>$${d.amount}</b> to <b>${d.campaign_name || ''}</b></div>
            <div class="donation-meta">
                <span>${formatDate(d.donation_date)}</span>
                <span>${d.payment_method}</span>
            </div>
            <div class="donation-actions">
                <button class="btn btn-secondary" onclick="viewDonation(${d.id})">View</button>
            </div>
        </div>`;
    }

    function updateStats() {
        const total = donations.reduce((sum, d) => sum + Number(d.amount), 0);
        const uniqueDonors = new Set(donations.map(d => d.donor_id)).size;
        totalDonations.textContent = `$${total.toLocaleString()}`;
        totalDonors.textContent = uniqueDonors;
    }

    function populateDropdowns() {
        donorSelect.innerHTML = '<option value="">Select Donor</option>' + donors.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
        campaignSelect.innerHTML = '<option value="">Select Campaign</option>' + campaigns.map(c => `<option value="${c.id}">${c.title}</option>`).join('');
        campaignFilter.innerHTML = '<option value="">All Campaigns</option>' + campaigns.map(c => `<option value="${c.id}">${c.title}</option>`).join('');
    }

    // Modal logic
    addDonationBtn.onclick = () => {
        donationForm.reset();
        donationModal.style.display = 'block';
    };
    closeBtns.forEach(btn => btn.onclick = () => donationModal.style.display = 'none');
    window.onclick = e => {
        if (e.target === donationModal) donationModal.style.display = 'none';
        if (e.target === viewDonationModal) viewDonationModal.style.display = 'none';
    };

    // View donation logic
    window.viewDonation = function(id) {
        const d = donations.find(x => x.id == id);
        if (!d) return;
        currentViewDonation = d;
        viewDonationBody.innerHTML = `
            <div><b>Donor:</b> ${d.donor_name || ''}</div>
            <div><b>Campaign:</b> ${d.campaign_name || ''}</div>
            <div><b>Amount:</b> $${d.amount}</div>
            <div><b>Date:</b> ${formatDate(d.donation_date)}</div>
            <div><b>Payment Method:</b> ${d.payment_method}</div>
            <div><b>Transaction ID:</b> ${d.transaction_id || ''}</div>
            <div><b>Notes:</b> ${d.notes || ''}</div>
        `;
        viewDonationModal.style.display = 'block';
    };
    viewCloseBtn.onclick = () => viewDonationModal.style.display = 'none';

    // Edit donation logic
    editDonationBtn.onclick = () => {
        if (!currentViewDonation) return;
        // Populate form
        donorSelect.value = currentViewDonation.donor_id;
        campaignSelect.value = currentViewDonation.campaign_id;
        donationForm.amount.value = currentViewDonation.amount;
        donationForm.paymentMethod.value = currentViewDonation.payment_method;
        donationForm.transactionId.value = currentViewDonation.transaction_id || '';
        donationForm.notes.value = currentViewDonation.notes || '';
        donationModal.style.display = 'block';
        viewDonationModal.style.display = 'none';
        // Mark as editing
        donationForm.setAttribute('data-edit-id', currentViewDonation.id);
    };

    // Delete donation logic
    deleteDonationBtn.onclick = async () => {
        if (!currentViewDonation) return;
        if (!confirm('Are you sure you want to delete this donation?')) return;
        const res = await fetch(`${API_BASE_URL}/donations/${currentViewDonation.id}`, {
            method: 'DELETE',
            headers: authHeader()
        });
        if (res.ok) {
            viewDonationModal.style.display = 'none';
            fetchData();
        } else {
            alert('Failed to delete donation');
        }
    };

    // Form submit (add or edit)
    donationForm.onsubmit = async e => {
        e.preventDefault();
        const data = {
            donor_id: donorSelect.value,
            campaign_id: campaignSelect.value,
            amount: donationForm.amount.value,
            payment_method: donationForm.paymentMethod.value,
            transaction_id: donationForm.transactionId.value,
            notes: donationForm.notes.value
        };
        const editId = donationForm.getAttribute('data-edit-id');
        let url = `${API_BASE_URL}/donations`;
        let method = 'POST';
        if (editId) {
            url += `/${editId}`;
            method = 'PUT';
        }
        const res = await fetch(url, {
            method,
            headers: { ...authHeader(), 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            donationModal.style.display = 'none';
            donationForm.removeAttribute('data-edit-id');
            fetchData();
        } else {
            alert('Failed to save donation');
        }
    };

    // Filters
    searchInput.oninput = renderDonations;
    campaignFilter.onchange = renderDonations;
    methodFilter.onchange = renderDonations;
    sortBy.onchange = renderDonations;

    // Helpers
    function formatDate(date) {
        return new Date(date).toLocaleDateString();
    }

    fetchData();
}); 