document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const resetPasswordForm = document.getElementById('resetPasswordForm');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const errorMessage = document.querySelector('.error-message');
    const successMessage = document.querySelector('.success-message');
    const loadingSpinner = document.querySelector('.loading-spinner');
    const passwordStrength = document.querySelector('.password-strength');
    const togglePasswordButtons = document.querySelectorAll('.toggle-password');
    const passwordInputs = document.querySelectorAll('input[type="password"]');

    // API Base URL
    const API_BASE_URL = 'http://localhost:3000/api';

    // Check if user is already logged in
    const token = localStorage.getItem('token');
    if (token) {
        window.location.href = 'dashboard.html';
        return;
    }

    // Get reset token from URL
    const urlParams = new URLSearchParams(window.location.search);
    const resetToken = urlParams.get('token');

    // If no reset token is present, redirect to forgot password page
    if (!resetToken) {
        window.location.href = 'forgot-password.html';
        return;
    }

    // Toggle password visibility
    togglePasswordButtons.forEach((button, index) => {
        button.addEventListener('click', () => {
            const input = passwordInputs[index];
            const icon = button.querySelector('i');
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    });

    // Check password strength
    passwordInput.addEventListener('input', () => {
        const strength = checkPasswordStrength(passwordInput.value);
        updatePasswordStrengthIndicator(strength);
    });

    // Handle form submission
    resetPasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Clear previous messages
        errorMessage.style.display = 'none';
        successMessage.style.display = 'none';

        // Get form values
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        // Validate password
        if (password.length < 8) {
            showError('Password must be at least 8 characters long');
            return;
        }

        if (password !== confirmPassword) {
            showError('Passwords do not match');
            return;
        }

        const strength = checkPasswordStrength(password);
        if (strength < 2) {
            showError('Password is too weak. Please use a stronger password');
            return;
        }

        try {
            showLoading();
            
            const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    token: resetToken,
                    password 
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to reset password');
            }

            // Show success message
            showSuccess('Your password has been reset successfully');
            
            // Clear form
            resetPasswordForm.reset();
            
            // Redirect to login page after 2 seconds
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);

        } catch (error) {
            console.error('Error:', error);
            showError(error.message || 'An error occurred. Please try again.');
        } finally {
            hideLoading();
        }
    });

    // Password strength checker
    function checkPasswordStrength(password) {
        let strength = 0;
        
        // Length check
        if (password.length >= 8) strength++;
        
        // Contains number
        if (/\d/.test(password)) strength++;
        
        // Contains lowercase
        if (/[a-z]/.test(password)) strength++;
        
        // Contains uppercase
        if (/[A-Z]/.test(password)) strength++;
        
        // Contains special character
        if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength++;
        
        return strength;
    }

    // Update password strength indicator
    function updatePasswordStrengthIndicator(strength) {
        const strengthTexts = ['Very Weak', 'Weak', 'Medium', 'Strong', 'Very Strong'];
        const strengthColors = ['#ff4444', '#ffbb33', '#ffeb3b', '#00C851', '#007E33'];
        
        if (strength === 0) {
            passwordStrength.style.display = 'none';
            return;
        }

        passwordStrength.style.display = 'block';
        passwordStrength.textContent = strengthTexts[strength - 1];
        passwordStrength.style.color = strengthColors[strength - 1];
    }

    // Show error message
    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
    }

    // Show success message
    function showSuccess(message) {
        successMessage.textContent = message;
        successMessage.style.display = 'block';
    }

    // Show loading spinner
    function showLoading() {
        loadingSpinner.style.display = 'flex';
    }

    // Hide loading spinner
    function hideLoading() {
        loadingSpinner.style.display = 'none';
    }
}); 