document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // DOM Elements
    const addItemBtn = document.getElementById('addItemBtn');
    const itemModal = document.getElementById('itemModal');
    const viewItemModal = document.getElementById('viewItemModal');
    const itemForm = document.getElementById('itemForm');
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    const statusFilter = document.getElementById('statusFilter');
    const sortBy = document.getElementById('sortBy');
    const inventoryGrid = document.getElementById('inventoryGrid');
    const loadingSpinner = document.querySelector('.loading-spinner');

    // API Base URL
    const API_BASE_URL = 'http://localhost:3000/api';

    // State
    let currentItems = [];
    let categories = new Set();
    let editingItemId = null;

    // Event Listeners
    addItemBtn.addEventListener('click', () => showItemModal());
    itemForm.addEventListener('submit', handleItemSubmit);
    searchInput.addEventListener('input', filterItems);
    categoryFilter.addEventListener('change', filterItems);
    statusFilter.addEventListener('change', filterItems);
    sortBy.addEventListener('change', filterItems);

    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === itemModal) {
            closeItemModal();
        }
        if (e.target === viewItemModal) {
            closeViewItemModal();
        }
    });

    // Initialize
    fetchItems();

    // Fetch all inventory items
    async function fetchItems() {
        try {
            showLoading();
            const response = await fetch(`${API_BASE_URL}/inventory`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch items');
            }

            const data = await response.json();
            currentItems = data;
            
            // Extract unique categories
            categories = new Set(data.map(item => item.category));
            updateCategoryFilter();
            
            // Update statistics
            updateStatistics();
            
            // Display items
            displayItems(data);
        } catch (error) {
            console.error('Error fetching items:', error);
            alert('Failed to load inventory items. Please try again.');
        } finally {
            hideLoading();
        }
    }

    // Display items in the grid
    function displayItems(items) {
        inventoryGrid.innerHTML = '';
        
        items.forEach(item => {
            const card = createItemCard(item);
            inventoryGrid.appendChild(card);
        });
    }

    // Create an item card
    function createItemCard(item) {
        const card = document.createElement('div');
        card.className = 'inventory-card';
        
        const status = getItemStatus(item);
        
        card.innerHTML = `
            <div class="inventory-card-header">
                <h3 class="inventory-card-title">${item.name}</h3>
                <span class="inventory-card-category">${item.category}</span>
            </div>
            <div class="inventory-card-content">
                <div class="inventory-card-info">
                    <div class="info-item">
                        <span class="info-label">Quantity</span>
                        <span class="info-value">${item.quantity}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Unit Price</span>
                        <span class="info-value">$${item.price.toFixed(2)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Total Value</span>
                        <span class="info-value">$${(item.quantity * item.price).toFixed(2)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Status</span>
                        <span class="status-badge status-${status.toLowerCase()}">${status}</span>
                    </div>
                </div>
            </div>
            <div class="inventory-card-actions">
                <button class="btn btn-secondary" onclick="viewItem('${item._id}')">
                    <i class="fas fa-eye"></i> View
                </button>
                <button class="btn btn-primary" onclick="editItem('${item._id}')">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn btn-danger" onclick="deleteItem('${item._id}')">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        `;
        
        return card;
    }

    // Get item status based on quantity and threshold
    function getItemStatus(item) {
        if (item.quantity <= 0) {
            return 'Out of Stock';
        } else if (item.quantity <= item.threshold) {
            return 'Low Stock';
        }
        return 'In Stock';
    }

    // Update category filter dropdown
    function updateCategoryFilter() {
        categoryFilter.innerHTML = '<option value="">All Categories</option>';
        categories.forEach(category => {
            categoryFilter.innerHTML += `<option value="${category}">${category}</option>`;
        });
    }

    // Update statistics
    function updateStatistics() {
        const totalItems = currentItems.length;
        const lowStockItems = currentItems.filter(item => item.quantity <= item.threshold && item.quantity > 0).length;
        const totalValue = currentItems.reduce((sum, item) => sum + (item.quantity * item.price), 0);
        const totalCategories = categories.size;

        document.getElementById('totalItems').textContent = totalItems;
        document.getElementById('lowStockItems').textContent = lowStockItems;
        document.getElementById('totalValue').textContent = `$${totalValue.toFixed(2)}`;
        document.getElementById('totalCategories').textContent = totalCategories;
    }

    // Filter and sort items
    function filterItems() {
        let filtered = [...currentItems];
        
        // Search filter
        const searchTerm = searchInput.value.toLowerCase();
        if (searchTerm) {
            filtered = filtered.filter(item => 
                item.name.toLowerCase().includes(searchTerm) ||
                item.description.toLowerCase().includes(searchTerm) ||
                item.category.toLowerCase().includes(searchTerm)
            );
        }
        
        // Category filter
        const category = categoryFilter.value;
        if (category) {
            filtered = filtered.filter(item => item.category === category);
        }
        
        // Status filter
        const status = statusFilter.value;
        if (status) {
            filtered = filtered.filter(item => {
                const itemStatus = getItemStatus(item).toLowerCase();
                return itemStatus === status;
            });
        }
        
        // Sort
        const sortValue = sortBy.value;
        filtered.sort((a, b) => {
            switch (sortValue) {
                case 'name':
                    return a.name.localeCompare(b.name);
                case 'quantity':
                    return b.quantity - a.quantity;
                case 'value':
                    return (b.quantity * b.price) - (a.quantity * a.price);
                case 'date':
                    return new Date(b.createdAt) - new Date(a.createdAt);
                default:
                    return 0;
            }
        });
        
        displayItems(filtered);
    }

    // Show add/edit item modal
    function showItemModal(item = null) {
        editingItemId = item ? item._id : null;
        document.getElementById('modalTitle').textContent = item ? 'Edit Item' : 'Add New Item';
        
        if (item) {
            document.getElementById('itemName').value = item.name;
            document.getElementById('itemCategory').value = item.category;
            document.getElementById('itemQuantity').value = item.quantity;
            document.getElementById('itemPrice').value = item.price;
            document.getElementById('itemDescription').value = item.description;
            document.getElementById('itemLocation').value = item.location;
            document.getElementById('itemThreshold').value = item.threshold;
        } else {
            itemForm.reset();
        }
        
        itemModal.style.display = 'block';
    }

    // Close add/edit item modal
    function closeItemModal() {
        itemModal.style.display = 'none';
        editingItemId = null;
        itemForm.reset();
    }

    // Handle item form submission
    async function handleItemSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(itemForm);
        const itemData = {
            name: formData.get('name'),
            category: formData.get('category'),
            quantity: parseInt(formData.get('quantity')),
            price: parseFloat(formData.get('price')),
            description: formData.get('description'),
            location: formData.get('location'),
            threshold: parseInt(formData.get('threshold'))
        };
        
        try {
            showLoading();
            
            const url = editingItemId 
                ? `${API_BASE_URL}/inventory/${editingItemId}`
                : `${API_BASE_URL}/inventory`;
                
            const response = await fetch(url, {
                method: editingItemId ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(itemData)
            });
            
            if (!response.ok) {
                throw new Error('Failed to save item');
            }
            
            closeItemModal();
            fetchItems();
            alert(editingItemId ? 'Item updated successfully' : 'Item added successfully');
        } catch (error) {
            console.error('Error saving item:', error);
            alert('Failed to save item. Please try again.');
        } finally {
            hideLoading();
        }
    }

    // View item details
    async function viewItem(itemId) {
        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/inventory/${itemId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch item details');
            }
            
            const item = await response.json();
            const status = getItemStatus(item);
            
            document.getElementById('viewItemName').textContent = item.name;
            document.getElementById('viewItemCategory').textContent = item.category;
            document.getElementById('viewItemQuantity').textContent = item.quantity;
            document.getElementById('viewItemPrice').textContent = `$${item.price.toFixed(2)}`;
            document.getElementById('viewItemValue').textContent = `$${(item.quantity * item.price).toFixed(2)}`;
            document.getElementById('viewItemDescription').textContent = item.description || 'N/A';
            document.getElementById('viewItemLocation').textContent = item.location;
            document.getElementById('viewItemStatus').textContent = status;
            
            viewItemModal.style.display = 'block';
            
            // Set up edit button
            document.getElementById('editItemBtn').onclick = () => {
                closeViewItemModal();
                showItemModal(item);
            };
        } catch (error) {
            console.error('Error fetching item details:', error);
            alert('Failed to load item details. Please try again.');
        } finally {
            hideLoading();
        }
    }

    // Close view item modal
    function closeViewItemModal() {
        viewItemModal.style.display = 'none';
    }

    // Delete item
    async function deleteItem(itemId) {
        if (!confirm('Are you sure you want to delete this item?')) {
            return;
        }
        
        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/inventory/${itemId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to delete item');
            }
            
            fetchItems();
            alert('Item deleted successfully');
        } catch (error) {
            console.error('Error deleting item:', error);
            alert('Failed to delete item. Please try again.');
        } finally {
            hideLoading();
        }
    }

    // Loading state management
    function showLoading() {
        loadingSpinner.style.display = 'flex';
    }

    function hideLoading() {
        loadingSpinner.style.display = 'none';
    }

    // Make functions available globally
    window.viewItem = viewItem;
    window.editItem = (itemId) => {
        const item = currentItems.find(i => i._id === itemId);
        if (item) {
            showItemModal(item);
        }
    };
    window.deleteItem = deleteItem;
}); 