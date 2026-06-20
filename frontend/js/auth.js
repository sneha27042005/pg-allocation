// ===== AUTHENTICATION HELPER FUNCTIONS =====

function checkAuthState() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const navLogin = document.getElementById('navLogin');
    const navLogout = document.getElementById('navLogout');
    const navProfile = document.getElementById('navProfile');
    const navAdmin = document.getElementById('navAdmin');

    if (token && user._id) {
        if (navLogin) navLogin.style.display = 'none';
        if (navLogout) navLogout.style.display = 'block';
        if (navProfile) navProfile.style.display = 'block';
        if (navAdmin && user.role === 'admin') navAdmin.style.display = 'block';
    } else {
        if (navLogin) navLogin.style.display = 'block';
        if (navLogout) navLogout.style.display = 'none';
        if (navProfile) navProfile.style.display = 'none';
        if (navAdmin) navAdmin.style.display = 'none';
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    showToast('Logged out successfully', 'info');
    setTimeout(() => window.location.href = 'index.html', 1000);
}

function showProfile() {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    alert(`
Profile Information:
Name: ${user.fullName}
Email: ${user.email}
Phone: ${user.phone || 'N/A'}
Department: ${user.department || 'N/A'}
Year: ${user.year || 'N/A'}
Subscription: ${user.isPaid ? 'Active ✅' : 'Inactive ❌'}
    `);
}

function toggleMenu() {
    const navLinks = document.getElementById('navLinks');
    if (navLinks) navLinks.classList.toggle('active');
}

// Toast notification system
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 4000);
}

// Check if user is authenticated
function isAuthenticated() {
    return !!localStorage.getItem('token');
}

// Get auth headers
function getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}