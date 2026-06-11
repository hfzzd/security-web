// Utility functions for the application

// ============================================================
// CSRF TOKEN HELPER
// Cara kerja:
//   1. Fetch GET /api/auth/csrf-token → server set cookie + kembalikan token JSON
//   2. Token disimpan di variabel module-level (cache 55 menit)
//   3. Setiap request POST/PUT/PATCH/DELETE sertakan token di header X-CSRF-Token
// ============================================================
let _csrfToken = null;
let _csrfTokenExpiry = 0; // timestamp milis kapan token expire

async function getCsrfToken() {
  const now = Date.now();
  // Gunakan cache jika token masih valid (belum expire)
  if (_csrfToken && now < _csrfTokenExpiry) {
    return _csrfToken;
  }
  try {
    const res = await fetch('/api/auth/csrf-token', {
      method: 'GET',
      credentials: 'include'   // penting: agar cookie csrfToken ikut disimpan
    });
    const data = await res.json();
    _csrfToken = data.csrfToken;
    _csrfTokenExpiry = now + (55 * 60 * 1000); // cache 55 menit (server expire 60 menit)
    return _csrfToken;
  } catch (err) {
    console.warn('Gagal mengambil CSRF token:', err.message);
    return null;
  }
}

// Show loading overlay
function showLoading() {
  // Check if loading overlay already exists
  let loadingOverlay = document.querySelector('.loading-overlay');
  
  if (!loadingOverlay) {
    // Create loading overlay
    loadingOverlay = document.createElement('div');
    loadingOverlay.className = 'loading-overlay';
    loadingOverlay.innerHTML = `
      <div class="spinner-border text-success" style="width: 3rem; height: 3rem;" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
    `;
    document.body.appendChild(loadingOverlay);
  } else {
    loadingOverlay.style.display = 'flex';
  }
}

// Hide loading overlay
function hideLoading() {
  const loadingOverlay = document.querySelector('.loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.style.display = 'none';
  }
}

// Show toast notification
function showToast(message, type = 'info') {
  // Check if toast container exists
  let toastContainer = document.querySelector('.toast-container');
  
  if (!toastContainer) {
    // Create toast container
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  
  // Create toast element
  const toastId = 'toast-' + Date.now();
  const toast = document.createElement('div');
  toast.className = `toast show bg-${type} text-white`;
  toast.setAttribute('role', 'alert');
  toast.setAttribute('aria-live', 'assertive');
  toast.setAttribute('aria-atomic', 'true');
  toast.setAttribute('id', toastId);
  
  toast.innerHTML = `
    <div class="toast-header bg-${type} text-white">
      <strong class="me-auto">${type.charAt(0).toUpperCase() + type.slice(1)}</strong>
      <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>
    <div class="toast-body">
      ${message}
    </div>
  `;
  
  toastContainer.appendChild(toast);
  
  // Add event listener to close button
  const closeButton = toast.querySelector('.btn-close');
  closeButton.addEventListener('click', () => {
    toast.remove();
  });
  
  // Auto remove after 5 seconds
  setTimeout(() => {
    toast.remove();
  }, 5000);
}

// Format date
function formatDate(dateString) {
  const options = { day: 'numeric', month: 'long', year: 'numeric' };
  return new Date(dateString).toLocaleDateString('id-ID', options);
}

// Format time
function formatTime(timeString) {
  return timeString.substring(0, 5);
}

// Get status badge class
function getStatusBadgeClass(status) {
  switch (status) {
    case 'pending': return 'badge-pending';
    case 'completed': return 'badge-completed';
    case 'cancelled': return 'badge-cancelled';
    case 'process': return 'badge-process';
    case 'resolved': return 'badge-resolved';
    default: return '';
  }
}

// Load user jadwal — dipanggil dari section #jadwal-saya
// (Fungsi ini di app.js sudah lengkap, di sini hanya alias untuk kompatibilitas)

// Load user laporan — dipanggil dari section #laporan-saya
// (Fungsi ini di app.js sudah lengkap, di sini hanya alias untuk kompatibilitas)