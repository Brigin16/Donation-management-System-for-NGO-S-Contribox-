document.addEventListener('DOMContentLoaded', () => {
    // API Base URL
    const API_BASE_URL = 'http://localhost:3002/api';

    // DOM Elements
    const registerForm = document.getElementById('registerForm');
    const loadingSpinner = document.querySelector('.loading-spinner');
    const errorMessage = document.querySelector('.error-message');
    const successMessage = document.querySelector('.success-message');
    const togglePasswordButtons = document.querySelectorAll('.toggle-password');
    const passwordField = document.getElementById('password');
    const confirmPasswordField = document.getElementById('confirmPassword');

    // Toggle password visibility
    togglePasswordButtons.forEach(button => {
        button.addEventListener('click', () => {
            const input = button.parentElement.querySelector('input');
            if (input.type === 'password') {
                input.type = 'text';
                button.querySelector('i').classList.remove('fa-eye');
                button.querySelector('i').classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                button.querySelector('i').classList.remove('fa-eye-slash');
                button.querySelector('i').classList.add('fa-eye');
            }
        });
    });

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
            }, 5000);
        }
    }

    // Handle registration form submission
    async function handleRegister(e) {
        e.preventDefault();
        
        try {
            // Get form data
            const firstName = document.getElementById('firstName').value.trim();
            const lastName = document.getElementById('lastName').value.trim();
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const phone = document.getElementById('phone').value.trim();
            const address = document.getElementById('address').value.trim();
            const terms = document.getElementById('terms').checked;

            // Validate input
            if (!firstName || !lastName || !email || !password || !confirmPassword || !phone || !address) {
                showError('Please fill in all required fields');
                return;
            }

            if (!terms) {
                showError('Please accept the Terms of Service and Privacy Policy');
                return;
            }

            if (password !== confirmPassword) {
                showError('Passwords do not match');
                return;
            }

            if (password.length < 8) {
                showError('Password must be at least 8 characters long');
                return;
            }

            showLoading();

            // Prepare registration data
            const userData = {
                name: `${firstName} ${lastName}`,
                email,
                password,
                phone,
                address
            };

            // Attempt registration
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(userData)
            }).catch(error => {
                console.error('Network error:', error);
                throw new Error('Unable to connect to server. Please check if the server is running and try again.');
            });

            let data;
            try {
                data = await response.json();
            } catch (error) {
                console.error('Response parsing error:', error);
                throw new Error('Server response was not valid JSON. Please try again.');
            }

            if (!response.ok) {
                console.error('Server error:', data);
                throw new Error(data.error || 'Registration failed. Please try again.');
            }

            // Show success message
            showSuccess('Registration successful! Redirecting to login...');

            // Redirect to login page
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);

        } catch (error) {
            console.error('Registration error:', error);
            showError(error.message || 'Failed to register. Please try again.');
        } finally {
            hideLoading();
        }
    }

    // Add form submit event listener
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }

    // Add input validation
    const emailInput = document.getElementById('email');
    emailInput.addEventListener('input', () => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (emailInput.value && !emailRegex.test(emailInput.value)) {
            emailInput.classList.add('invalid');
        } else {
            emailInput.classList.remove('invalid');
        }
    });

    passwordField.addEventListener('input', () => {
        if (passwordField.value.length < 8) {
            passwordField.classList.add('invalid');
        } else {
            passwordField.classList.remove('invalid');
        }
    });

    confirmPasswordField.addEventListener('input', () => {
        if (confirmPasswordField.value !== passwordField.value) {
            confirmPasswordField.classList.add('invalid');
        } else {
            confirmPasswordField.classList.remove('invalid');
        }
    });
}); 