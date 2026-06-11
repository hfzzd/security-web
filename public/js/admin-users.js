/**
 * JavaScript untuk mengelola admin dan user pada akun superadmin
 * Fitur CRUD untuk admin dan user
 */

// Variabel global
let currentUserRole = 'user';
let isLoggedIn = false;
let users = [];
let members = [];

// Fungsi inisialisasi
document.addEventListener('DOMContentLoaded', () => {
  // Cek login dan role dari localStorage
  checkLoginStatus();
  
  // Setup event listeners
  setupEventListeners();
  
  // Load data
  loadData();
});

// Cek status login dan role pengguna
function checkLoginStatus() {
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');
  
  if (user && token) {
    isLoggedIn = true;
    currentUserRole = user.role;
    
    // Update tampilan berdasarkan role
    updateUIBasedOnRole();
    
    // Set nama admin di navbar
    document.getElementById('adminName').textContent = user.name;
    
    // Jika superadmin, tampilkan badge superadmin
    if (currentUserRole === 'superadmin') {
      const roleDisplay = document.getElementById('roleDisplay');
      if (roleDisplay) {
        roleDisplay.textContent = 'Super Administrator';
        roleDisplay.classList.remove('admin-badge');
        roleDisplay.classList.add('super-admin-badge');
      }
    }
  } else {
    // Redirect ke halaman login jika tidak login
    window.location.href = 'index.html#login';
  }
}

// Update UI berdasarkan role
function updateUIBasedOnRole() {
  // Sembunyikan elemen yang hanya untuk superadmin jika bukan superadmin
  if (currentUserRole !== 'superadmin') {
    document.querySelectorAll('.super-admin-only').forEach(el => {
      el.style.display = 'none';
    });
  } else {
    document.querySelectorAll('.super-admin-only').forEach(el => {
      el.style.display = '';
    });
  }
}

// Setup event listeners
function setupEventListeners() {
  // Navigasi sidebar
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      const target = this.getAttribute('href').substring(1);
      showSection(target);
    });
  });
  
  // Form tambah user
  const addUserForm = document.getElementById('addUserForm');
  if (addUserForm) {
    addUserForm.addEventListener('submit', function(e) {
      e.preventDefault();
      addUser();
    });
  }
  
  // Form edit user
  const editUserForm = document.getElementById('editUserForm');
  if (editUserForm) {
    editUserForm.addEventListener('submit', function(e) {
      e.preventDefault();
      updateUser();
    });
  }
  
  // Tombol simpan user
  const saveUserBtn = document.getElementById('saveUserBtn');
  if (saveUserBtn) {
    saveUserBtn.addEventListener('click', function() {
      addUser();
    });
  }
  
  // Tombol simpan admin
  const saveAdminBtn = document.getElementById('saveAdminBtn');
  if (saveAdminBtn) {
    saveAdminBtn.addEventListener('click', function() {
      addAdmin();
    });
  }
  
  // Tombol tambah anggota
  const addMemberBtn = document.getElementById('addMemberBtn');
  if (addMemberBtn) {
    addMemberBtn.addEventListener('click', function() {
      showAddMemberModal();
    });
  }
  
  // Form tambah anggota
  const addMemberForm = document.getElementById('addMemberForm');
  if (addMemberForm) {
    addMemberForm.addEventListener('submit', function(e) {
      e.preventDefault();
      addMember();
    });
  }
  
  // Tombol simpan anggota
  const saveMemberBtn = document.getElementById('saveMemberBtn');
  if (saveMemberBtn) {
    saveMemberBtn.addEventListener('click', function() {
      addMember();
    });
  }
}

// Load data dari API atau localStorage (simulasi)
function loadData() {
  // Simulasi data untuk demo
  users = [
    { id: 1, name: 'Administrator', email: 'admin@sampahkita.com', location: 'Kantor Pusat', role: 'admin' },
    { id: 2, name: 'Super Administrator', email: 'superadmin@sampahkita.com', location: 'Kantor Pusat', role: 'superadmin' },
    { id: 3, name: 'Budi Santoso', email: 'budi@example.com', location: 'Jakarta Selatan', role: 'user' },
    { id: 4, name: 'Ani Wijaya', email: 'ani@example.com', location: 'Jakarta Timur', role: 'user' },
    { id: 5, name: 'Dedi Kurniawan', email: 'dedi@example.com', location: 'Jakarta Barat', role: 'user' }
  ];
  
  // Simulasi data anggota
  members = [
    { id: 1, name: 'Kelompok RT 01', location: 'Jakarta Selatan', coordinator: 'Budi Santoso', members: 15 },
    { id: 2, name: 'Komunitas Peduli Lingkungan', location: 'Jakarta Timur', coordinator: 'Ani Wijaya', members: 23 },
    { id: 3, name: 'Karang Taruna RW 03', location: 'Jakarta Barat', coordinator: 'Dedi Kurniawan', members: 18 }
  ];
  
  // Tampilkan data
  displayDashboardData();
  displayUsersData();
  displayAdminsData();
  displayMembersData();
}

// Tampilkan data dashboard
function displayDashboardData() {
  // Update jumlah total pengguna
  const totalUsersElement = document.getElementById('totalUsers');
  if (totalUsersElement) {
    totalUsersElement.textContent = users.length;
  }
}

// Tampilkan data users
function displayUsersData() {
  const usersTable = document.getElementById('usersTable');
  if (!usersTable) return;
  
  usersTable.innerHTML = '';
  
  users.forEach(user => {
    // Jika user adalah admin atau superadmin dan current user bukan superadmin, skip
    if ((user.role === 'admin' || user.role === 'superadmin') && currentUserRole !== 'superadmin') return;
    
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${user.name}</td>
      <td>${user.email}</td>
      <td>${user.location}</td>
      <td>
        <span class="badge ${user.role === 'admin' ? 'bg-success' : user.role === 'superadmin' ? 'bg-danger' : 'bg-primary'}">
          ${user.role === 'superadmin' ? 'Super Admin' : user.role === 'admin' ? 'Admin' : 'User'}
        </span>
      </td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editUser(${user.id})"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteUser(${user.id})"><i class="bi bi-trash"></i></button>
      </td>
    `;
    usersTable.appendChild(row);
  });
}

// Tampilkan data admins (khusus superadmin)
function displayAdminsData() {
  const adminsTable = document.getElementById('adminsTable');
  if (!adminsTable) return;
  
  adminsTable.innerHTML = '';
  
  users.filter(user => user.role === 'admin').forEach(admin => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${admin.name}</td>
      <td>${admin.email}</td>
      <td>${admin.location}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editUser(${admin.id})"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteUser(${admin.id})"><i class="bi bi-trash"></i></button>
        <button class="btn btn-sm btn-outline-success me-1" onclick="assignTask(${admin.id})"><i class="bi bi-list-task"></i></button>
      </td>
    `;
    adminsTable.appendChild(row);
  });
}

// Tampilkan data anggota
function displayMembersData() {
  const membersTable = document.getElementById('membersTable');
  if (!membersTable) return;
  
  membersTable.innerHTML = '';
  
  members.forEach(member => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${member.name}</td>
      <td>${member.location}</td>
      <td>${member.coordinator}</td>
      <td>${member.members}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editMember(${member.id})"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteMember(${member.id})"><i class="bi bi-trash"></i></button>
      </td>
    `;
    membersTable.appendChild(row);
  });
}

// Tambah user baru
function addUser() {
  const name = document.getElementById('userName').value;
  const email = document.getElementById('userEmail').value;
  const password = document.getElementById('userPassword').value;
  const location = document.getElementById('userLocation').value;
  const role = document.getElementById('userRole').value;
  
  // Validasi input
  if (!name || !email || !password || !location || !role) {
    showToast('Semua field harus diisi', 'danger');
    return;
  }
  
  // Cek apakah email sudah digunakan
  if (users.some(user => user.email === email)) {
    showToast('Email sudah digunakan', 'danger');
    return;
  }
  
  // Buat user baru
  const newUser = {
    id: users.length + 1,
    name,
    email,
    password, // Dalam aplikasi nyata, password harus di-hash
    location,
    role
  };
  
  // Tambahkan ke array users
  users.push(newUser);
  
  // Refresh tampilan
  displayUsersData();
  displayAdminsData();
  displayDashboardData();
  
  // Reset form dan tutup modal
  document.getElementById('addUserForm').reset();
  const modal = bootstrap.Modal.getInstance(document.getElementById('addUserModal'));
  modal.hide();
  
  showToast('User berhasil ditambahkan', 'success');
}

// Tambah admin baru (khusus superadmin)
function addAdmin() {
  const name = document.getElementById('adminNameInput').value;
  const email = document.getElementById('adminEmail').value;
  const password = document.getElementById('adminPassword').value;
  const location = document.getElementById('adminLocation').value;
  
  // Validasi input
  if (!name || !email || !password || !location) {
    showToast('Semua field harus diisi', 'danger');
    return;
  }
  
  // Cek apakah email sudah digunakan
  if (users.some(user => user.email === email)) {
    showToast('Email sudah digunakan', 'danger');
    return;
  }
  
  // Buat admin baru
  const newAdmin = {
    id: users.length + 1,
    name,
    email,
    password, // Dalam aplikasi nyata, password harus di-hash
    location,
    role: 'admin'
  };
  
  // Tambahkan ke array users
  users.push(newAdmin);
  
  // Refresh tampilan
  displayAdminsData();
  displayDashboardData();
  
  // Reset form dan tutup modal
  document.getElementById('addAdminForm').reset();
  const modal = bootstrap.Modal.getInstance(document.getElementById('addAdminModal'));
  modal.hide();
  
  showToast('Admin berhasil ditambahkan', 'success');
}

// Edit user
function editUser(userId) {
  // Cari user berdasarkan ID
  const user = users.find(u => u.id === userId);
  if (!user) {
    showToast('User tidak ditemukan', 'danger');
    return;
  }
  
  // Isi form edit dengan data user
  document.getElementById('editUserId').value = user.id;
  document.getElementById('editUserName').value = user.name;
  document.getElementById('editUserEmail').value = user.email;
  document.getElementById('editUserPassword').value = '';
  document.getElementById('editUserLocation').value = user.location;
  document.getElementById('editUserRole').value = user.role;
  
  // Tampilkan modal edit
  const editModal = new bootstrap.Modal(document.getElementById('editUserModal'));
  editModal.show();
}

// Update user
function updateUser() {
  const userId = parseInt(document.getElementById('editUserId').value);
  const name = document.getElementById('editUserName').value;
  const email = document.getElementById('editUserEmail').value;
  const password = document.getElementById('editUserPassword').value;
  const location = document.getElementById('editUserLocation').value;
  const role = document.getElementById('editUserRole').value;
  
  // Validasi input
  if (!name || !email || !location || !role) {
    showToast('Nama, email, lokasi, dan role harus diisi', 'danger');
    return;
  }
  
  // Cek apakah email sudah digunakan oleh user lain
  if (users.some(user => user.email === email && user.id !== userId)) {
    showToast('Email sudah digunakan oleh user lain', 'danger');
    return;
  }
  
  // Update user
  const userIndex = users.findIndex(u => u.id === userId);
  if (userIndex !== -1) {
    users[userIndex] = {
      ...users[userIndex],
      name,
      email,
      location,
      role
    };
    
    // Update password jika diisi
    if (password) {
      users[userIndex].password = password; // Dalam aplikasi nyata, password harus di-hash
    }
    
    // Refresh tampilan
    displayUsersData();
    displayAdminsData();
    
    // Tutup modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('editUserModal'));
    modal.hide();
    
    showToast('User berhasil diupdate', 'success');
  } else {
    showToast('User tidak ditemukan', 'danger');
  }
}

// Hapus user
function deleteUser(userId) {
  // Konfirmasi hapus
  if (!confirm('Apakah Anda yakin ingin menghapus user ini?')) {
    return;
  }
  
  // Cari user berdasarkan ID
  const userIndex = users.findIndex(u => u.id === userId);
  if (userIndex !== -1) {
    // Hapus user dari array
    users.splice(userIndex, 1);
    
    // Refresh tampilan
    displayUsersData();
    displayAdminsData();
    displayDashboardData();
    
    showToast('User berhasil dihapus', 'success');
  } else {
    showToast('User tidak ditemukan', 'danger');
  }
}

// Tampilkan modal tambah anggota
function showAddMemberModal() {
  const addMemberModal = new bootstrap.Modal(document.getElementById('addMemberModal'));
  addMemberModal.show();
}

// Tambah anggota baru
function addMember() {
  const name = document.getElementById('memberName').value;
  const location = document.getElementById('memberLocation').value;
  const coordinator = document.getElementById('memberCoordinator').value;
  const memberCount = document.getElementById('memberCount').value;
  
  // Validasi input
  if (!name || !location || !coordinator || !memberCount) {
    showToast('Semua field harus diisi', 'danger');
    return;
  }
  
  // Buat anggota baru
  const newMember = {
    id: members.length + 1,
    name,
    location,
    coordinator,
    members: parseInt(memberCount)
  };
  
  // Tambahkan ke array members
  members.push(newMember);
  
  // Refresh tampilan
  displayMembersData();
  
  // Reset form dan tutup modal
  document.getElementById('addMemberForm').reset();
  const modal = bootstrap.Modal.getInstance(document.getElementById('addMemberModal'));
  modal.hide();
  
  showToast('Anggota berhasil ditambahkan', 'success');
}

// Edit anggota
function editMember(memberId) {
  // Cari anggota berdasarkan ID
  const member = members.find(m => m.id === memberId);
  if (!member) {
    showToast('Anggota tidak ditemukan', 'danger');
    return;
  }
  
  // Isi form edit dengan data anggota
  document.getElementById('editMemberId').value = member.id;
  document.getElementById('editMemberName').value = member.name;
  document.getElementById('editMemberLocation').value = member.location;
  document.getElementById('editMemberCoordinator').value = member.coordinator;
  document.getElementById('editMemberCount').value = member.members;
  
  // Tampilkan modal edit
  const editModal = new bootstrap.Modal(document.getElementById('editMemberModal'));
  editModal.show();
}

// Update anggota
function updateMember() {
  const memberId = parseInt(document.getElementById('editMemberId').value);
  const name = document.getElementById('editMemberName').value;
  const location = document.getElementById('editMemberLocation').value;
  const coordinator = document.getElementById('editMemberCoordinator').value;
  const memberCount = document.getElementById('editMemberCount').value;
  
  // Validasi input
  if (!name || !location || !coordinator || !memberCount) {
    showToast('Semua field harus diisi', 'danger');
    return;
  }
  
  // Update anggota
  const memberIndex = members.findIndex(m => m.id === memberId);
  if (memberIndex !== -1) {
    members[memberIndex] = {
      ...members[memberIndex],
      name,
      location,
      coordinator,
      members: parseInt(memberCount)
    };
    
    // Refresh tampilan
    displayMembersData();
    
    // Tutup modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('editMemberModal'));
    modal.hide();
    
    showToast('Anggota berhasil diupdate', 'success');
  } else {
    showToast('Anggota tidak ditemukan', 'danger');
  }
}

// Hapus anggota
function deleteMember(memberId) {
  // Konfirmasi hapus
  if (!confirm('Apakah Anda yakin ingin menghapus anggota ini?')) {
    return;
  }
  
  // Cari anggota berdasarkan ID
  const memberIndex = members.findIndex(m => m.id === memberId);
  if (memberIndex !== -1) {
    // Hapus anggota dari array
    members.splice(memberIndex, 1);
    
    // Refresh tampilan
    displayMembersData();
    
    showToast('Anggota berhasil dihapus', 'success');
  } else {
    showToast('Anggota tidak ditemukan', 'danger');
  }
}

// Tampilkan toast notification
function showToast(message, type = 'info') {
  const toastContainer = document.querySelector('.toast-container') || document.createElement('div');
  if (!document.querySelector('.toast-container')) {
    toastContainer.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    document.body.appendChild(toastContainer);
  }
  
  const toastId = 'toast-' + Date.now();
  const toastHtml = `
    <div id="${toastId}" class="toast align-items-center text-white bg-${type} border-0" role="alert" aria-live="assertive" aria-atomic="true">
      <div class="d-flex">
        <div class="toast-body">
          ${message}
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    </div>
  `;
  
  toastContainer.insertAdjacentHTML('beforeend', toastHtml);
  
  const toastElement = document.getElementById(toastId);
  const toast = new bootstrap.Toast(toastElement, { delay: 5000 });
  toast.show();
  
  // Auto remove after shown
  toastElement.addEventListener('hidden.bs.toast', function () {
    this.remove();
  });
}