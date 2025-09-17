document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    // DOM Elements
    const profileForm = document.getElementById('profileForm');
    const passwordForm = document.getElementById('passwordForm');
    const notificationForm = document.getElementById('notificationForm');
    const themeSelect = document.getElementById('theme');
    const languageSelect = document.getElementById('language');
    const timezoneSelect = document.getElementById('timezone');
    const currencySelect = document.getElementById('currency');
    const loadingSpinner = document.querySelector('.loading-spinner');
    const saveProfileBtn = document.getElementById('saveProfile');
    const savePasswordBtn = document.getElementById('savePassword');
    const saveNotificationBtn = document.getElementById('saveNotification');
    const savePreferencesBtn = document.getElementById('savePreferences');

    // API Base URL
    const API_BASE_URL = 'http://localhost:3000/api';

    // Fetch user settings
    async function fetchUserSettings() {
        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/users/settings`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch user settings');
            }

            const settings = await response.json();
            populateSettings(settings);

        } catch (error) {
            console.error('Error fetching user settings:', error);
            showError('Failed to load user settings. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Populate settings forms with user data
    function populateSettings(settings) {
        // Profile settings
        document.getElementById('firstName').value = settings.profile.first_name || '';
        document.getElementById('lastName').value = settings.profile.last_name || '';
        document.getElementById('email').value = settings.profile.email || '';
        document.getElementById('phone').value = settings.profile.phone || '';
        document.getElementById('address').value = settings.profile.address || '';
        document.getElementById('bio').value = settings.profile.bio || '';

        // Notification settings
        document.getElementById('emailNotifications').checked = settings.notifications.email || false;
        document.getElementById('smsNotifications').checked = settings.notifications.sms || false;
        document.getElementById('campaignUpdates').checked = settings.notifications.campaign_updates || false;
        document.getElementById('donationReceipts').checked = settings.notifications.donation_receipts || false;
        document.getElementById('eventReminders').checked = settings.notifications.event_reminders || false;
        document.getElementById('volunteerOpportunities').checked = settings.notifications.volunteer_opportunities || false;

        // Preferences
        themeSelect.value = settings.preferences.theme || 'light';
        languageSelect.value = settings.preferences.language || 'en';
        timezoneSelect.value = settings.preferences.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
        currencySelect.value = settings.preferences.currency || 'USD';

        // Apply theme
        applyTheme(settings.preferences.theme || 'light');
    }

    // Save profile settings
    async function saveProfile(event) {
        event.preventDefault();
        
        const formData = {
            first_name: document.getElementById('firstName').value,
            last_name: document.getElementById('lastName').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            address: document.getElementById('address').value,
            bio: document.getElementById('bio').value
        };

        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/users/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                throw new Error('Failed to update profile');
            }

            showSuccess('Profile updated successfully');

        } catch (error) {
            console.error('Error updating profile:', error);
            showError('Failed to update profile. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Save password
    async function savePassword(event) {
        event.preventDefault();
        
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        // Validate passwords
        if (newPassword !== confirmPassword) {
            showError('New passwords do not match');
            return;
        }

        if (newPassword.length < 8) {
            showError('Password must be at least 8 characters long');
            return;
        }

        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/users/password`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    current_password: currentPassword,
                    new_password: newPassword
                })
            });

            if (!response.ok) {
                throw new Error('Failed to update password');
            }

            // Clear password fields
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmPassword').value = '';

            showSuccess('Password updated successfully');

        } catch (error) {
            console.error('Error updating password:', error);
            showError('Failed to update password. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Save notification settings
    async function saveNotifications(event) {
        event.preventDefault();
        
        const formData = {
            email: document.getElementById('emailNotifications').checked,
            sms: document.getElementById('smsNotifications').checked,
            campaign_updates: document.getElementById('campaignUpdates').checked,
            donation_receipts: document.getElementById('donationReceipts').checked,
            event_reminders: document.getElementById('eventReminders').checked,
            volunteer_opportunities: document.getElementById('volunteerOpportunities').checked
        };

        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/users/notifications`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                throw new Error('Failed to update notification settings');
            }

            showSuccess('Notification settings updated successfully');

        } catch (error) {
            console.error('Error updating notification settings:', error);
            showError('Failed to update notification settings. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Save preferences
    async function savePreferences(event) {
        event.preventDefault();
        
        const formData = {
            theme: themeSelect.value,
            language: languageSelect.value,
            timezone: timezoneSelect.value,
            currency: currencySelect.value
        };

        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/users/preferences`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                throw new Error('Failed to update preferences');
            }

            // Apply theme immediately
            applyTheme(formData.theme);

            showSuccess('Preferences updated successfully');

        } catch (error) {
            console.error('Error updating preferences:', error);
            showError('Failed to update preferences. Please try again later.');
        } finally {
            hideLoading();
        }
    }

    // Apply theme
    function applyTheme(theme) {
        document.body.className = theme;
        localStorage.setItem('theme', theme);
    }

    // Event Listeners
    profileForm.addEventListener('submit', saveProfile);
    passwordForm.addEventListener('submit', savePassword);
    notificationForm.addEventListener('submit', saveNotifications);
    savePreferencesBtn.addEventListener('click', savePreferences);

    // Initialize timezone select with all available timezones
    function initializeTimezoneSelect() {
        const timezones = Intl.supportedValuesOf('timeZone');
        
        timezones.forEach(timezone => {
            const option = document.createElement('option');
            option.value = timezone;
            option.textContent = timezone;
            timezoneSelect.appendChild(option);
        });

        // Set default timezone
        const defaultTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        timezoneSelect.value = defaultTimezone;
    }

    // Initialize currency select with common currencies
    function initializeCurrencySelect() {
        const currencies = [
            { code: 'USD', name: 'US Dollar' },
            { code: 'EUR', name: 'Euro' },
            { code: 'GBP', name: 'British Pound' },
            { code: 'JPY', name: 'Japanese Yen' },
            { code: 'CAD', name: 'Canadian Dollar' },
            { code: 'AUD', name: 'Australian Dollar' },
            { code: 'CHF', name: 'Swiss Franc' },
            { code: 'CNY', name: 'Chinese Yuan' },
            { code: 'INR', name: 'Indian Rupee' },
            { code: 'BRL', name: 'Brazilian Real' }
        ];

        currencies.forEach(currency => {
            const option = document.createElement('option');
            option.value = currency.code;
            option.textContent = `${currency.code} - ${currency.name}`;
            currencySelect.appendChild(option);
        });

        // Set default currency
        currencySelect.value = 'USD';
    }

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

    // Initialize settings
    fetchUserSettings();
    initializeTimezoneSelect();
    initializeCurrencySelect();
}); 