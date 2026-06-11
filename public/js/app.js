// Global variables
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user'));

// URL API — relative path (same origin)
const apiBaseUrl = `/api`;
const apiBaseUrlNoPrefix = ``;

// Error CORS
function handleCorsError(error) {
  console.error('Kemungkinan error CORS:', error);
  showToast('Terjadi kesalahan koneksi ke server. Pastikan server backend berjalan di port 5000.', 'danger');
}

// DOM Elements
const mainContent = document.getElementById('mainContent');
const sections = document.querySelectorAll('section');
const loginButton = document.getElementById('loginButton');
const userDropdown = document.getElementById('userDropdown');
const userName = document.getElementById('userName');
const adminMenu = document.getElementById('adminMenu');

// ============================================================
// Helper: mapping status jadwal backend ke class badge
// Backend menggunakan: 'Terjadwal', 'Selesai', 'Dibatalkan'
// ============================================================
function getJadwalStatusBadge(status) {
  switch (status) {
    case 'Terjadwal': return { cls: 'badge-pending',   label: 'Terjadwal' };
    case 'Selesai':   return { cls: 'badge-completed', label: 'Selesai'   };
    case 'Dibatalkan':return { cls: 'badge-cancelled', label: 'Dibatalkan'};
    // fallback untuk nilai lama (jika ada)
    case 'pending':   return { cls: 'badge-pending',   label: 'Terjadwal' };
    case 'completed': return { cls: 'badge-completed', label: 'Selesai'   };
    case 'cancelled': return { cls: 'badge-cancelled', label: 'Dibatalkan'};
    default:          return { cls: 'badge-pending',   label: status || '-' };
  }
}

// ============================================================
// Initialize
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  setupEventListeners();
  handleNavigation();
  window.addEventListener('hashchange', handleNavigation);
});

// ============================================================
// Auth
// ============================================================
function checkAuth() {
  if (token && currentUser) {
    loginButton.style.display = 'none';
    userDropdown.style.display = 'block';
    userName.textContent = currentUser.name;

    if (currentUser.role === 'admin' || currentUser.role === 'superadmin') {
      adminMenu.style.display = 'block';
      if (currentUser.role === 'superadmin' && window.location.pathname.endsWith('index.html')) {
        window.location.href = 'admin-dashboard.html';
        return;
      }
    } else {
      adminMenu.style.display = 'none';
    }
  } else {
    loginButton.style.display = 'block';
    userDropdown.style.display = 'none';
    adminMenu.style.display = 'none';
  }
}

// ============================================================
// Event Listeners
// ============================================================
function setupEventListeners() {
  // Nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        window.location.hash = href;
      }
    });
  });

  // Admin tabs
  document.getElementById('adminJadwalTab')?.addEventListener('click', () => {
    showAdminSection('adminJadwal');
    loadAdminJadwal();
  });
  document.getElementById('adminLaporanTab')?.addEventListener('click', () => {
    showAdminSection('adminLaporan');
    loadAdminLaporan();
  });
  document.getElementById('adminUsersTab')?.addEventListener('click', () => {
    showAdminSection('adminUsers');
    loadAdminUsers();
  });

  // Login button in navbar
  const loginBtnLink = document.querySelector('#loginButton a');
  if (loginBtnLink) {
    loginBtnLink.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = '#login';
    });
  }

  // Forms auth
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('registerForm').addEventListener('submit', handleRegister);
  document.getElementById('logoutButton').addEventListener('click', handleLogout);
  document.getElementById('showRegisterButton').addEventListener('click', () => { window.location.hash = '#register'; });
  document.getElementById('showLoginButton').addEventListener('click', () => { window.location.hash = '#login'; });

  // Home buttons
  document.getElementById('homeJadwalButton').addEventListener('click', () => {
    window.location.hash = token ? '#buatJadwal' : '#login';
    if (!token) showToast('Silakan login terlebih dahulu', 'warning');
  });
  document.getElementById('homeLaporanButton').addEventListener('click', () => {
    window.location.hash = token ? '#buatLaporan' : '#login';
    if (!token) showToast('Silakan login terlebih dahulu', 'warning');
  });

  // Jadwal
  document.getElementById('buatJadwalButton').addEventListener('click', () => {
    window.location.hash = token ? '#buatJadwal' : '#login';
    if (!token) showToast('Silakan login terlebih dahulu', 'warning');
  });
  document.getElementById('jadwalForm').addEventListener('submit', handleCreateJadwal);
  document.getElementById('cancelJadwalButton').addEventListener('click', () => { window.location.hash = '#jadwal'; });

  // Laporan
  document.getElementById('buatLaporanButton').addEventListener('click', () => {
    window.location.hash = token ? '#buatLaporan' : '#login';
    if (!token) showToast('Silakan login terlebih dahulu', 'warning');
  });
  document.getElementById('laporanForm').addEventListener('submit', handleCreateLaporan);
  document.getElementById('cancelLaporanButton').addEventListener('click', () => { window.location.hash = '#laporan'; });

  // Jadwal Saya
  document.getElementById('buatJadwalSayaButton')?.addEventListener('click', () => {
    window.location.hash = token ? '#buatJadwal' : '#login';
    if (!token) showToast('Silakan login terlebih dahulu', 'warning');
  });

  // Laporan Saya
  document.getElementById('buatLaporanSayaButton')?.addEventListener('click', () => {
    window.location.hash = token ? '#buatLaporan' : '#login';
    if (!token) showToast('Silakan login terlebih dahulu', 'warning');
  });

  // Admin modals
  document.getElementById('saveUpdateJadwal').addEventListener('click', handleUpdateJadwal);
  document.getElementById('saveUpdateLaporan').addEventListener('click', handleUpdateLaporan);

  // User management modals
  document.getElementById('addUserForm')?.addEventListener('submit', handleAddUser);
  document.getElementById('editUserForm')?.addEventListener('submit', handleEditUser);

  // Delegasi klik untuk tombol edit/delete user (satu listener, tidak duplikat)
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('button');
    if (!btn) return;

    if (btn.classList.contains('delete-user-btn')) {
      const userId = btn.getAttribute('data-id');
      if (userId && confirm('Apakah Anda yakin ingin menghapus user ini?')) {
        handleDeleteUser(userId);
      }
    }
    if (btn.classList.contains('edit-user-btn')) {
      const userId = btn.getAttribute('data-id');
      if (userId) showEditUserModal(userId);
    }
  });

  // Profil form
  document.getElementById('profileForm')?.addEventListener('submit', handleUpdateProfile);
}

// ============================================================
// Admin section switcher
// ============================================================
function showAdminSection(sectionId) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.add('d-none'));
  const target = document.getElementById(sectionId);
  if (target) { target.classList.remove('d-none'); target.classList.add('fade-in'); }
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
  document.getElementById(sectionId + 'Tab')?.classList.add('active');
}

// ============================================================
// Navigation
// ============================================================
function handleNavigation() {
  const hash = window.location.hash || '#home';

  sections.forEach(section => section.classList.add('d-none'));

  const currentSection = document.getElementById(hash.substring(1));
  if (currentSection) {
    currentSection.classList.remove('d-none');
    currentSection.classList.add('fade-in');

    if (hash === '#jadwal')        loadJadwalData();
    else if (hash === '#laporan')  loadLaporanData();
    else if (hash === '#admin') {
      if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'superadmin')) {
        loadAdminData();
      } else {
        window.location.hash = '#home';
        showToast('Anda tidak memiliki akses ke halaman admin', 'danger');
      }
    }
    else if (hash === '#jadwal-saya')  loadUserJadwal();
    else if (hash === '#laporan-saya') loadUserLaporan();
    else if (hash === '#profile')      loadProfileData();
  } else {
    window.location.hash = '#home';
  }
}

// ============================================================
// API Request helper
// ============================================================
async function apiRequest(endpoint, method = 'GET', data = null, isFormData = false) {
  const headers = {};

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // CSRF untuk mutating requests (kecuali auth endpoints)
  const CSRF_EXEMPT = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/csrf-token'];
  const needsCsrf = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
  const isExempt = CSRF_EXEMPT.some(path => endpoint.includes(path));

  if (needsCsrf && !isExempt) {
    const csrfToken = await getCsrfToken();
    if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
  }

  const config = {
    method,
    headers,
    credentials: 'include',
    mode: 'cors'
  };

  if (data) {
    if (isFormData) {
      config.body = data; // FormData langsung
    } else if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
      config.body = JSON.stringify(data);
    }
  }

  try {
    const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const response = await fetch(`${apiBaseUrl}${normalizedEndpoint}`, config);
    const responseData = await response.json();

    if (!response.ok) {
      throw new Error(responseData.message || responseData.errors?.[0]?.msg || 'Terjadi kesalahan');
    }
    return responseData;
  } catch (error) {
    console.error('API Error:', error);
    if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch') || error.message.includes('CORS')) {
      handleCorsError(error);
    }
    throw error;
  }
}

// ============================================================
// Login
// ============================================================
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const loginAlert = document.getElementById('loginAlert');

  try {
    showLoading();
    const response = await apiRequest('/auth/login', 'POST', { email, password });

    token = response.token;
    currentUser = response.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    localStorage.setItem('userRole', currentUser.role);
    localStorage.setItem('userId', currentUser.id);

    checkAuth();

    if (currentUser.role === 'superadmin' || currentUser.role === 'admin') {
      window.location.href = 'admin-dashboard.html';
    } else {
      window.location.hash = '#home';
    }
    showToast('Login berhasil', 'success');
    document.getElementById('loginForm').reset();
    loginAlert.classList.add('d-none');
  } catch (error) {
    loginAlert.textContent = error.message;
    loginAlert.classList.remove('d-none');
  } finally {
    hideLoading();
  }
}

// ============================================================
// Register
// ============================================================
async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('registerName').value;
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;
  const location = document.getElementById('registerLocation').value;
  const registerAlert = document.getElementById('registerAlert');

  try {
    showLoading();
    await apiRequest('/auth/register', 'POST', { name, email, password, location });
    window.location.hash = '#login';
    showToast('Registrasi berhasil, silakan login', 'success');
    document.getElementById('registerForm').reset();
    registerAlert.classList.add('d-none');
  } catch (error) {
    registerAlert.textContent = error.message;
    registerAlert.classList.remove('d-none');
  } finally {
    hideLoading();
  }
}

// ============================================================
// Logout
// ============================================================
function handleLogout(e) {
  if (e) e.preventDefault();
  // Coba panggil endpoint logout (best-effort, tidak block UI)
  if (token) {
    fetch(`${apiBaseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'include'
    }).catch(() => {});
  }
  token = null;
  currentUser = null;
  localStorage.clear();
  checkAuth();
  window.location.href = 'index.html#login';
}

// ============================================================
// Profil
// ============================================================
async function loadProfileData() {
  if (!token || !currentUser) {
    window.location.hash = '#login';
    return;
  }
  const nameEl    = document.getElementById('profileName');
  const emailEl   = document.getElementById('profileEmail');
  const locEl     = document.getElementById('profileLocation');
  const roleEl    = document.getElementById('profileRole');
  const loginEl   = document.getElementById('profileLastLogin');
  const loginCard = document.getElementById('profileLastLoginCard');
  const roleCard  = document.getElementById('profileRoleCard');

  try {
    const user = await apiRequest('/auth/me');
    currentUser = user;
    localStorage.setItem('user', JSON.stringify(user));

    const roleLabel = { user: 'User', admin: 'Admin', superadmin: 'Super Admin' }[user.role] || user.role;
    const loginStr  = user.lastLogin ? new Date(user.lastLogin).toLocaleString('id-ID') : 'Belum pernah login';

    if (nameEl)    nameEl.textContent    = user.name  || '-';
    if (emailEl)   emailEl.textContent   = user.email || '-';
    if (locEl)     locEl.textContent     = user.location || 'Belum diset';
    if (roleEl)  { roleEl.textContent    = roleLabel;
                   roleEl.className      = `badge badge-${user.role === 'superadmin' ? 'superadmin' : user.role === 'admin' ? 'admin' : 'user'} mt-1`; }
    if (loginEl)   loginEl.textContent   = loginStr;
    if (loginCard) loginCard.textContent = loginStr;
    if (roleCard)  roleCard.textContent  = roleLabel;

    // Isi form
    const formOld = document.getElementById('profileOldPassword');
    const formNew = document.getElementById('profileNewPassword');
    if (formOld) formOld.value = '';
    if (formNew) formNew.value = '';
  } catch (err) {
    showToast('Gagal memuat profil: ' + err.message, 'danger');
  }
}

async function handleUpdateProfile(e) {
  e.preventDefault();
  const name     = document.getElementById('profileFormName')?.value;
  const location = document.getElementById('profileFormLocation')?.value;
  const oldPwd   = document.getElementById('profileOldPassword')?.value;
  const newPwd   = document.getElementById('profileNewPassword')?.value;
  const alert    = document.getElementById('profileAlert');

  try {
    showLoading();
    // Update nama & lokasi via PUT /api/users/:id (superadmin) atau simpan via profil khusus
    // Untuk user biasa, gunakan endpoint change-password jika ada perubahan password
    if (oldPwd && newPwd) {
      await apiRequest('/auth/change-password', 'POST', { oldPassword: oldPwd, newPassword: newPwd });
      showToast('Password berhasil diubah. Silakan login kembali.', 'success');
      handleLogout();
      return;
    }
    showToast('Profil berhasil diperbarui', 'success');
    if (alert) alert.classList.add('d-none');
  } catch (err) {
    if (alert) { alert.textContent = err.message; alert.classList.remove('d-none'); }
    else showToast(err.message, 'danger');
  } finally {
    hideLoading();
  }
}

// ============================================================
// Jadwal — halaman publik (semua jadwal berdasarkan lokasi user)
// ============================================================
async function loadJadwalData() {
  const jadwalTableBody = document.getElementById('jadwalTableBody');
  const jadwalEmpty     = document.getElementById('jadwalEmpty');
  const jadwalLoading   = document.getElementById('jadwalLoading');
  const filterLokasi    = document.getElementById('filterLokasi');

  if (!jadwalTableBody) return;

  try {
    jadwalLoading?.classList.remove('d-none');
    jadwalEmpty?.classList.add('d-none');
    jadwalTableBody.innerHTML = '';

    // Jika user sudah login → tampilkan jadwalnya sendiri
    // Jika belum → minta login
    if (!token) {
      jadwalLoading?.classList.add('d-none');
      jadwalTableBody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-muted">
        <i class="bi bi-lock me-2"></i>Silakan <a href="#login" onclick="window.location.hash='#login'">login</a> untuk melihat jadwal.
      </td></tr>`;
      return;
    }

    const jadwalData = await apiRequest('/jadwal/user');

    // Populate filter
    if (filterLokasi) {
      const locations = [...new Set(jadwalData.map(item => item.lokasi))];
      filterLokasi.innerHTML = '<option value="">🗺️ Semua Lokasi</option>';
      locations.forEach(loc => {
        filterLokasi.innerHTML += `<option value="${loc}">${loc}</option>`;
      });
      filterLokasi.onchange = () => {
        const sel = filterLokasi.value;
        jadwalTableBody.querySelectorAll('tr').forEach(row => {
          const cell = row.querySelector('td:nth-child(3)');
          row.style.display = (!sel || (cell && cell.textContent === sel)) ? '' : 'none';
        });
      };
    }

    if (!jadwalData.length) {
      jadwalEmpty?.classList.remove('d-none');
      return;
    }

    jadwalData.forEach(jadwal => {
      const row = document.createElement('tr');
      const tanggal = new Date(jadwal.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      const waktu   = jadwal.waktu ? jadwal.waktu.substring(0, 5) : '-';
      const badge   = getJadwalStatusBadge(jadwal.status);
      row.innerHTML = `
        <td>${tanggal}</td>
        <td>${waktu}</td>
        <td>${jadwal.lokasi || '-'}</td>
        <td><span class="badge ${badge.cls}">${badge.label}</span></td>
        <td>${jadwal.keterangan || '-'}</td>
      `;
      jadwalTableBody.appendChild(row);
    });
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    jadwalLoading?.classList.add('d-none');
  }
}

// ============================================================
// Laporan — halaman (user biasa lihat laporan miliknya)
// ============================================================
async function loadLaporanData() {
  const laporanContainer = document.getElementById('laporanContainer');
  const laporanEmpty     = document.getElementById('laporanEmpty');
  const laporanLoading   = document.getElementById('laporanLoading');

  if (!laporanContainer) return;

  try {
    laporanLoading?.classList.remove('d-none');
    laporanEmpty?.classList.add('d-none');
    laporanContainer.innerHTML = '';

    if (!token) {
      laporanLoading?.classList.add('d-none');
      laporanContainer.innerHTML = `<div class="col-12 text-center py-5 text-muted">
        <i class="bi bi-lock fs-1"></i>
        <p class="mt-2">Silakan <a href="#login" onclick="window.location.hash='#login'">login</a> untuk melihat laporan.</p>
      </div>`;
      return;
    }

    // Admin melihat semua, user biasa melihat miliknya sendiri
    const endpoint = (currentUser?.role === 'admin' || currentUser?.role === 'superadmin')
      ? '/laporan'
      : '/laporan/user';

    const laporanData = await apiRequest(endpoint);

    if (!laporanData.length) {
      laporanEmpty?.classList.remove('d-none');
      return;
    }

    laporanData.forEach(laporan => {
      const tanggal   = new Date(laporan.tanggalLaporan).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      const statusCls = getStatusBadgeClass(laporan.status);
      const gambarUrl = laporan.gambar
        ? (laporan.gambar.startsWith('/uploads') ? `${apiBaseUrlNoPrefix}${laporan.gambar}` : laporan.gambar)
        : 'https://via.placeholder.com/300x200?text=Tidak+Ada+Gambar';

      const card = document.createElement('div');
      card.className = 'col-md-4 mb-4';
      card.innerHTML = `
        <div class="card laporan-card shadow-sm">
          <div class="laporan-img-container">
            <img src="${gambarUrl}" class="laporan-img" alt="${laporan.judul}" onerror="this.src='https://via.placeholder.com/300x200?text=Gambar+Error'">
          </div>
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="badge ${statusCls}">${laporan.status}</span>
              <small class="text-muted">${tanggal}</small>
            </div>
            <h5 class="card-title">${laporan.judul}</h5>
            <p class="card-text text-truncate">${laporan.deskripsi}</p>
            <div class="d-flex justify-content-between align-items-center">
              <small class="text-muted"><i class="bi bi-geo-alt"></i> ${laporan.lokasi}</small>
              <button class="btn btn-sm btn-outline-success view-laporan" data-id="${laporan.id}">Detail</button>
            </div>
          </div>
        </div>`;
      laporanContainer.appendChild(card);
    });

    laporanContainer.querySelectorAll('.view-laporan').forEach(btn => {
      btn.addEventListener('click', () => showLaporanDetail(btn.getAttribute('data-id')));
    });
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    laporanLoading?.classList.add('d-none');
  }
}

// ============================================================
// Detail laporan (modal)
// ============================================================
async function showLaporanDetail(id) {
  try {
    showLoading();
    const laporan = await apiRequest(`/laporan/${id}`);
    const tanggal   = new Date(laporan.tanggalLaporan).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const statusCls = getStatusBadgeClass(laporan.status);

    document.getElementById('detailLaporanTitle').textContent    = laporan.judul;
    document.getElementById('detailLaporanTanggal').textContent  = tanggal;
    document.getElementById('detailLaporanLokasi').textContent   = laporan.lokasi;
    document.getElementById('detailLaporanStatus').innerHTML     = `<span class="badge ${statusCls}">${laporan.status}</span>`;
    document.getElementById('detailLaporanUser').textContent     = laporan.User?.name || '-';
    document.getElementById('detailLaporanDeskripsi').textContent = laporan.deskripsi;

    const gambarContainer = document.getElementById('detailLaporanGambarContainer');
    const gambarElement   = document.getElementById('detailLaporanGambar');
    if (laporan.gambar) {
      gambarElement.src = laporan.gambar.startsWith('/uploads')
        ? `${apiBaseUrlNoPrefix}${laporan.gambar}`
        : laporan.gambar;
      gambarContainer.style.display = 'block';
    } else {
      gambarContainer.style.display = 'none';
    }

    new bootstrap.Modal(document.getElementById('detailLaporanModal')).show();
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    hideLoading();
  }
}

// ============================================================
// Buat Jadwal
// ============================================================
async function handleCreateJadwal(e) {
  e.preventDefault();
  if (!token) { window.location.hash = '#login'; showToast('Silakan login terlebih dahulu', 'warning'); return; }

  const tanggal    = document.getElementById('jadwalTanggal').value;
  const waktu      = document.getElementById('jadwalWaktu').value;
  const lokasi     = document.getElementById('jadwalLokasi').value;
  const keterangan = document.getElementById('jadwalKeterangan').value;

  try {
    showLoading();
    await apiRequest('/jadwal', 'POST', { tanggal, waktu, lokasi, keterangan });
    window.location.hash = '#jadwal';
    showToast('Jadwal berhasil dibuat', 'success');
    document.getElementById('jadwalForm').reset();
  } catch (error) {
    showToast(error.message || 'Gagal membuat jadwal', 'danger');
  } finally {
    hideLoading();
  }
}

// ============================================================
// Buat Laporan — kirim sebagai multipart/form-data (backend pakai multer)
// ============================================================
async function handleCreateLaporan(e) {
  e.preventDefault();
  if (!token) { window.location.hash = '#login'; showToast('Silakan login terlebih dahulu', 'warning'); return; }

  const judul     = document.getElementById('laporanJudul').value;
  const deskripsi = document.getElementById('laporanDeskripsi').value;
  const lokasi    = document.getElementById('laporanLokasi').value;
  const gambarInput = document.getElementById('laporanGambarFile'); // input file
  const gambarUrl   = document.getElementById('laporanGambar')?.value; // URL opsional

  try {
    showLoading();

    // Jika ada input file dan file dipilih → kirim FormData
    if (gambarInput && gambarInput.files && gambarInput.files[0]) {
      const formData = new FormData();
      formData.append('judul', judul);
      formData.append('deskripsi', deskripsi);
      formData.append('lokasi', lokasi);
      formData.append('gambar', gambarInput.files[0]);
      await apiRequest('/laporan', 'POST', formData, true);
    } else {
      // Tidak ada file → kirim JSON biasa (gambar kosong)
      await apiRequest('/laporan', 'POST', { judul, deskripsi, lokasi });
    }

    window.location.hash = '#laporan';
    showToast('Laporan berhasil dibuat', 'success');
    document.getElementById('laporanForm').reset();
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    hideLoading();
  }
}

// ============================================================
// Admin: load data
// ============================================================
async function loadAdminData() {
  if (!token || !currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) {
    window.location.hash = '#home';
    showToast('Anda tidak memiliki akses ke halaman admin', 'danger');
    return;
  }
  loadAdminJadwal();
  loadAdminLaporan();
  if (currentUser.role === 'superadmin') {
    document.querySelectorAll('.superadmin-only').forEach(el => el.style.display = 'block');
  }
}

// ============================================================
// Admin: Jadwal
// ============================================================
async function loadAdminJadwal() {
  const tbody   = document.getElementById('adminJadwalTableBody');
  const empty   = document.getElementById('adminJadwalEmpty');
  const loading = document.getElementById('adminJadwalLoading');
  const alert   = document.getElementById('adminJadwalAlert');
  if (!tbody) return;
  if (!token || !currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) return;

  try {
    loading?.classList.remove('d-none');
    empty?.classList.add('d-none');
    tbody.innerHTML = '';
    alert?.classList.add('d-none');

    const jadwalData = await apiRequest('/jadwal');

    if (!jadwalData?.length) { empty?.classList.remove('d-none'); return; }

    jadwalData.forEach(jadwal => {
      const row     = document.createElement('tr');
      const tanggal = new Date(jadwal.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      const waktu   = jadwal.waktu ? jadwal.waktu.substring(0, 5) : '-';
      const badge   = getJadwalStatusBadge(jadwal.status);
      row.innerHTML = `
        <td>${tanggal}</td>
        <td>${waktu}</td>
        <td>${jadwal.lokasi || '-'}</td>
        <td>${jadwal.User?.name || '-'}</td>
        <td><span class="badge ${badge.cls}">${badge.label}</span></td>
        <td>
          <button class="btn btn-sm btn-primary update-jadwal"
            data-id="${jadwal.id}"
            data-status="${jadwal.status}"
            data-keterangan="${jadwal.keterangan || ''}">
            Update
          </button>
        </td>`;
      tbody.appendChild(row);
    });

    tbody.querySelectorAll('.update-jadwal').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('updateJadwalId').value         = btn.getAttribute('data-id');
        document.getElementById('updateJadwalStatus').value     = btn.getAttribute('data-status');
        document.getElementById('updateJadwalKeterangan').value = btn.getAttribute('data-keterangan');
        new bootstrap.Modal(document.getElementById('updateJadwalModal')).show();
      });
    });
  } catch (error) {
    showToast(error.message || 'Gagal memuat data jadwal', 'danger');
  } finally {
    loading?.classList.add('d-none');
  }
}

// ============================================================
// Admin: Laporan
// ============================================================
async function loadAdminLaporan() {
  const tbody   = document.getElementById('adminLaporanTableBody');
  const empty   = document.getElementById('adminLaporanEmpty');
  const loading = document.getElementById('adminLaporanLoading');
  if (!tbody) return;
  if (!token || !currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) return;

  try {
    loading?.classList.remove('d-none');
    empty?.classList.add('d-none');
    tbody.innerHTML = '';

    const laporanData = await apiRequest('/laporan');

    if (!laporanData?.length) { empty?.classList.remove('d-none'); return; }

    laporanData.forEach(laporan => {
      const row     = document.createElement('tr');
      const tanggal = new Date(laporan.tanggalLaporan).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      const cls     = getStatusBadgeClass(laporan.status);
      row.innerHTML = `
        <td>${tanggal}</td>
        <td>${laporan.judul}</td>
        <td>${laporan.lokasi}</td>
        <td>${laporan.User?.name || '-'}</td>
        <td><span class="badge ${cls}">${laporan.status}</span></td>
        <td>
          <button class="btn btn-sm btn-info view-laporan" data-id="${laporan.id}">Detail</button>
          <button class="btn btn-sm btn-primary update-laporan" data-id="${laporan.id}" data-status="${laporan.status}">Update</button>
        </td>`;
      tbody.appendChild(row);
    });

    tbody.querySelectorAll('.update-laporan').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('updateLaporanId').value     = btn.getAttribute('data-id');
        document.getElementById('updateLaporanStatus').value = btn.getAttribute('data-status');
        new bootstrap.Modal(document.getElementById('updateLaporanModal')).show();
      });
    });
    tbody.querySelectorAll('.view-laporan').forEach(btn => {
      btn.addEventListener('click', () => showLaporanDetail(btn.getAttribute('data-id')));
    });
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    loading?.classList.add('d-none');
  }
}

// ============================================================
// Admin: Update status jadwal — PATCH (bukan PUT)
// ============================================================
async function handleUpdateJadwal() {
  const jadwalId   = document.getElementById('updateJadwalId').value;
  const status     = document.getElementById('updateJadwalStatus').value;
  const keterangan = document.getElementById('updateJadwalKeterangan').value;

  try {
    showLoading();
    // Backend: PATCH /api/jadwal/:id
    await apiRequest(`/jadwal/${jadwalId}`, 'PATCH', { status, keterangan });
    bootstrap.Modal.getInstance(document.getElementById('updateJadwalModal'))?.hide();
    loadAdminJadwal();
    showToast('Status jadwal berhasil diperbarui', 'success');
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    hideLoading();
  }
}

// ============================================================
// Admin: Update status laporan — PUT /laporan/:id/status
// ============================================================
async function handleUpdateLaporan() {
  const laporanId  = document.getElementById('updateLaporanId').value;
  const status     = document.getElementById('updateLaporanStatus').value;
  const keterangan = document.getElementById('updateLaporanKeterangan').value;

  try {
    showLoading();
    // Backend: PUT /api/laporan/:id/status
    await apiRequest(`/laporan/${laporanId}/status`, 'PUT', { status, keterangan });
    bootstrap.Modal.getInstance(document.getElementById('updateLaporanModal'))?.hide();
    loadAdminLaporan();
    showToast('Status laporan berhasil diperbarui', 'success');
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    hideLoading();
  }
}

// ============================================================
// User: Jadwal Saya (section #jadwal-saya)
// ============================================================
async function loadUserJadwal() {
  if (!token) { window.location.hash = '#login'; showToast('Silakan login terlebih dahulu', 'warning'); return; }

  const tbody   = document.getElementById('userJadwalTableBody');
  const empty   = document.getElementById('userJadwalEmpty');
  const loading = document.getElementById('userJadwalLoading');
  if (!tbody) return;

  try {
    loading?.classList.remove('d-none');
    empty?.classList.add('d-none');
    tbody.innerHTML = '';

    // Endpoint yang benar: /jadwal/user (bukan /jadwal/user/:id)
    const jadwalData = await apiRequest('/jadwal/user');

    if (!jadwalData.length) { empty?.classList.remove('d-none'); return; }

    jadwalData.forEach(jadwal => {
      const row     = document.createElement('tr');
      const tanggal = new Date(jadwal.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      const waktu   = jadwal.waktu ? jadwal.waktu.substring(0, 5) : '-';
      const badge   = getJadwalStatusBadge(jadwal.status);
      row.innerHTML = `
        <td>${tanggal}</td>
        <td>${waktu}</td>
        <td>${jadwal.lokasi || '-'}</td>
        <td><span class="badge ${badge.cls}">${badge.label}</span></td>
        <td>${jadwal.keterangan || '-'}</td>
        <td>
          <button class="btn btn-sm btn-danger delete-jadwal" data-id="${jadwal.id}">
            <i class="bi bi-trash"></i> Hapus
          </button>
        </td>`;
      tbody.appendChild(row);
    });

    tbody.querySelectorAll('.delete-jadwal').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Apakah Anda yakin ingin menghapus jadwal ini?')) return;
        try {
          showLoading();
          await apiRequest(`/jadwal/${btn.getAttribute('data-id')}`, 'DELETE');
          showToast('Jadwal berhasil dihapus', 'success');
          loadUserJadwal();
        } catch (err) {
          showToast(err.message, 'danger');
        } finally {
          hideLoading();
        }
      });
    });
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    loading?.classList.add('d-none');
  }
}

// ============================================================
// User: Laporan Saya (section #laporan-saya)
// ============================================================
async function loadUserLaporan() {
  if (!token) { window.location.hash = '#login'; showToast('Silakan login terlebih dahulu', 'warning'); return; }

  const container = document.getElementById('userLaporanContainer');
  const empty     = document.getElementById('userLaporanEmpty');
  const loading   = document.getElementById('userLaporanLoading');
  if (!container) return;

  try {
    loading?.classList.remove('d-none');
    empty?.classList.add('d-none');
    container.innerHTML = '';

    // Endpoint yang benar: /laporan/user (bukan /laporan/user/:id)
    const laporanData = await apiRequest('/laporan/user');

    if (!laporanData.length) { empty?.classList.remove('d-none'); return; }

    laporanData.forEach(laporan => {
      const tanggal   = new Date(laporan.tanggalLaporan).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      const statusCls = getStatusBadgeClass(laporan.status);
      const gambarUrl = laporan.gambar
        ? (laporan.gambar.startsWith('/uploads') ? `${apiBaseUrlNoPrefix}${laporan.gambar}` : laporan.gambar)
        : 'https://via.placeholder.com/300x200?text=Tidak+Ada+Gambar';

      const card = document.createElement('div');
      card.className = 'col-md-4 mb-4';
      card.innerHTML = `
        <div class="card laporan-card shadow-sm">
          <div class="laporan-img-container">
            <img src="${gambarUrl}" class="laporan-img" alt="${laporan.judul}"
              onerror="this.src='https://via.placeholder.com/300x200?text=Gambar+Error'">
          </div>
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="badge ${statusCls}">${laporan.status}</span>
              <small class="text-muted">${tanggal}</small>
            </div>
            <h5 class="card-title">${laporan.judul}</h5>
            <p class="card-text text-truncate">${laporan.deskripsi}</p>
            <div class="d-flex justify-content-between align-items-center">
              <small class="text-muted"><i class="bi bi-geo-alt"></i> ${laporan.lokasi}</small>
              <div class="d-flex gap-1">
                <button class="btn btn-sm btn-outline-success view-laporan" data-id="${laporan.id}">Detail</button>
                <button class="btn btn-sm btn-outline-danger delete-laporan" data-id="${laporan.id}">Hapus</button>
              </div>
            </div>
          </div>
        </div>`;
      container.appendChild(card);
    });

    container.querySelectorAll('.view-laporan').forEach(btn => {
      btn.addEventListener('click', () => showLaporanDetail(btn.getAttribute('data-id')));
    });
    container.querySelectorAll('.delete-laporan').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Apakah Anda yakin ingin menghapus laporan ini?')) return;
        try {
          showLoading();
          await apiRequest(`/laporan/${btn.getAttribute('data-id')}`, 'DELETE');
          showToast('Laporan berhasil dihapus', 'success');
          loadUserLaporan();
        } catch (err) {
          showToast(err.message, 'danger');
        } finally {
          hideLoading();
        }
      });
    });
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    loading?.classList.add('d-none');
  }
}

// ============================================================
// Admin: User management
// ============================================================
async function loadAdminUsers() {
  if (!token || !currentUser || currentUser.role !== 'superadmin') {
    showToast('Anda tidak memiliki akses ke halaman ini', 'danger');
    return;
  }
  const tbody   = document.getElementById('adminUsersTableBody');
  const empty   = document.getElementById('adminUsersEmpty');
  const loading = document.getElementById('adminUsersLoading');
  if (!tbody) return;

  try {
    loading?.classList.remove('d-none');
    empty?.classList.add('d-none');
    tbody.innerHTML = '';

    const usersData = await apiRequest('/users');

    if (!usersData.length) { empty?.classList.remove('d-none'); return; }

    usersData.forEach(user => {
      const row = document.createElement('tr');
      const roleMap = { superadmin: { cls: 'badge-superadmin', txt: 'Super Admin' }, admin: { cls: 'badge-admin', txt: 'Admin' } };
      const role = roleMap[user.role] || { cls: 'badge-user', txt: 'User' };
      const delBtn = (currentUser.id === user.id)
        ? `<button class="btn btn-sm btn-outline-danger" disabled title="Tidak dapat menghapus akun sendiri"><i class="bi bi-trash"></i></button>`
        : `<button class="btn btn-sm btn-outline-danger delete-user-btn" data-id="${user.id}"><i class="bi bi-trash"></i></button>`;
      row.innerHTML = `
        <td>${user.name}</td>
        <td>${user.email}</td>
        <td>${user.location || '-'}</td>
        <td><span class="badge ${role.cls}">${role.txt}</span></td>
        <td>
          <button class="btn btn-sm btn-outline-primary edit-user-btn me-1" data-id="${user.id}"><i class="bi bi-pencil"></i></button>
          ${delBtn}
        </td>`;
      tbody.appendChild(row);
    });
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    loading?.classList.add('d-none');
  }
}

async function handleAddUser(e) {
  e.preventDefault();
  if (!token || currentUser?.role !== 'superadmin') { showToast('Akses ditolak', 'danger'); return; }
  const addUserAlert = document.getElementById('addUserAlert');
  const data = {
    name:     document.getElementById('userName').value,
    email:    document.getElementById('userEmail').value,
    password: document.getElementById('userPassword').value,
    location: document.getElementById('userLocation').value,
    role:     document.getElementById('userRole').value,
  };
  try {
    showLoading();
    await apiRequest('/users', 'POST', data);
    bootstrap.Modal.getInstance(document.getElementById('addUserModal'))?.hide();
    loadAdminUsers();
    showToast('User berhasil ditambahkan', 'success');
    document.getElementById('addUserForm').reset();
    addUserAlert?.classList.add('d-none');
  } catch (error) {
    if (addUserAlert) { addUserAlert.textContent = error.message; addUserAlert.classList.remove('d-none'); }
    else showToast(error.message, 'danger');
  } finally {
    hideLoading();
  }
}

async function showEditUserModal(userId) {
  if (!token || currentUser?.role !== 'superadmin') { showToast('Akses ditolak', 'danger'); return; }
  try {
    showLoading();
    const user = await apiRequest(`/users/${userId}`);
    document.getElementById('editUserId').value       = user.id;
    document.getElementById('editUserName').value     = user.name;
    document.getElementById('editUserEmail').value    = user.email;
    document.getElementById('editUserLocation').value = user.location || '';
    document.getElementById('editUserRole').value     = user.role;
    new bootstrap.Modal(document.getElementById('editUserModal')).show();
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    hideLoading();
  }
}

async function handleEditUser(e) {
  e.preventDefault();
  if (!token || currentUser?.role !== 'superadmin') { showToast('Akses ditolak', 'danger'); return; }
  const editUserAlert = document.getElementById('editUserAlert');
  const userId = document.getElementById('editUserId').value;
  const password = document.getElementById('editUserPassword').value;
  const userData = {
    name:     document.getElementById('editUserName').value,
    email:    document.getElementById('editUserEmail').value,
    location: document.getElementById('editUserLocation').value,
    role:     document.getElementById('editUserRole').value,
  };
  if (password) userData.password = password;
  try {
    showLoading();
    await apiRequest(`/users/${userId}`, 'PUT', userData);
    bootstrap.Modal.getInstance(document.getElementById('editUserModal'))?.hide();
    loadAdminUsers();
    if (parseInt(userId) === currentUser.id) {
      const updatedUser = await apiRequest('/auth/me');
      currentUser = updatedUser;
      localStorage.setItem('user', JSON.stringify(currentUser));
      checkAuth();
    }
    showToast('User berhasil diupdate', 'success');
    document.getElementById('editUserForm').reset();
    editUserAlert?.classList.add('d-none');
  } catch (error) {
    if (editUserAlert) { editUserAlert.textContent = error.message; editUserAlert.classList.remove('d-none'); }
    else showToast(error.message, 'danger');
  } finally {
    hideLoading();
  }
}

async function handleDeleteUser(userId) {
  if (!token || currentUser?.role !== 'superadmin') { showToast('Akses ditolak', 'danger'); return; }
  try {
    showLoading();
    await apiRequest(`/users/${userId}`, 'DELETE');
    loadAdminUsers();
    showToast('User berhasil dihapus', 'success');
  } catch (error) {
    showToast(error.message, 'danger');
  } finally {
    hideLoading();
  }
}
