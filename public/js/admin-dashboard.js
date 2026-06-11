/**
 * JavaScript untuk halaman dashboard admin
 */

// Simulasi data untuk demo
const mockUsers = [
  { id: 1, name: 'Administrator', email: 'admin@sampahkita.com', location: 'Kantor Pusat', role: 'admin' },
  { id: 2, name: 'Super Administrator', email: 'superadmin@sampahkita.com', location: 'Kantor Pusat', role: 'superadmin' },
  { id: 3, name: 'Budi Santoso', email: 'budi@example.com', location: 'Jakarta Selatan', role: 'user' },
  { id: 4, name: 'Ani Wijaya', email: 'ani@example.com', location: 'Jakarta Timur', role: 'user' },
  { id: 5, name: 'Dedi Kurniawan', email: 'dedi@example.com', location: 'Jakarta Barat', role: 'user' }
];

const mockSchedules = [
  { id: 1, date: '2025-05-15', time: '09:00', location: 'Jakarta Selatan', user: 'Budi Santoso', status: 'Terjadwal' },
  { id: 2, date: '2025-05-16', time: '10:30', location: 'Jakarta Timur', user: 'Ani Wijaya', status: 'Terjadwal' },
  { id: 3, date: '2025-05-14', time: '14:00', location: 'Jakarta Barat', user: 'Dedi Kurniawan', status: 'Selesai' }
];

const mockReports = [
  { id: 1, date: '2025-05-14', user: 'Budi Santoso', type: 'Keluhan', description: 'Sampah tidak diambil sesuai jadwal', status: 'Baru' },
  { id: 2, date: '2025-05-13', user: 'Ani Wijaya', type: 'Saran', description: 'Penambahan jadwal pengambilan', status: 'Diproses' },
  { id: 3, date: '2025-05-12', user: 'Dedi Kurniawan', type: 'Pujian', description: 'Petugas sangat ramah', status: 'Selesai' }
];

// Fungsi untuk menampilkan data
function displayDashboardData() {
  // Fungsi untuk mendapatkan data dari API
  fetchData('/api/users', 'GET')
    .then(data => {
      document.getElementById('totalUsers').textContent = data.length || mockUsers.length;
      console.debug('Data users berhasil dimuat:', data);
    })
    .catch(error => {
      console.error('Error loading users:', error);
      document.getElementById('totalUsers').textContent = mockUsers.length;
    });

  fetchData('/api/jadwal', 'GET')
    .then(data => {
      const activeSchedules = data.filter(s => s.status === 'Terjadwal').length;
      document.getElementById('activeSchedules').textContent = activeSchedules || mockSchedules.filter(s => s.status === 'Terjadwal').length;
      console.debug('Data jadwal berhasil dimuat:', data);
      
      // Tampilkan jadwal terbaru
      const recentSchedulesTable = document.getElementById('recentSchedulesTable');
      recentSchedulesTable.innerHTML = '';
      const schedules = data.length ? data.slice(0, 3) : mockSchedules.slice(0, 3);
      schedules.forEach(schedule => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${schedule.tanggal || schedule.date}</td>
          <td>${schedule.lokasi || schedule.location}</td>
          <td><span class="badge bg-${schedule.status === 'Terjadwal' ? 'warning' : 'success'}">${
            schedule.status}</span></td>
        `;
        recentSchedulesTable.appendChild(row);
      });
    })
    .catch(error => {
      console.error('Error loading schedules:', error);
      // Fallback ke data mock
      const recentSchedulesTable = document.getElementById('recentSchedulesTable');
      recentSchedulesTable.innerHTML = '';
      mockSchedules.slice(0, 3).forEach(schedule => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${schedule.date}</td>
          <td>${schedule.location}</td>
          <td><span class="badge bg-${schedule.status === 'Terjadwal' ? 'warning' : 'success'}">${
            schedule.status}</span></td>
        `;
        recentSchedulesTable.appendChild(row);
      });
      document.getElementById('activeSchedules').textContent = mockSchedules.filter(s => s.status === 'Terjadwal').length;
    });

  fetchData('/api/laporan', 'GET')
    .then(data => {
      const newReports = data.filter(r => r.status === 'pending' || r.status === 'Baru').length;
      document.getElementById('newReports').textContent = newReports || mockReports.filter(r => r.status === 'Baru').length;
      console.debug('Data laporan berhasil dimuat:', data);
      
      // Tampilkan laporan terbaru
      const recentReportsTable = document.getElementById('recentReportsTable');
      recentReportsTable.innerHTML = '';
      const reports = data.length ? data.slice(0, 3) : mockReports.slice(0, 3);
      reports.forEach(report => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${report.tanggalLaporan || report.date}</td>
          <td>${report.User ? report.User.name : report.user}</td>
          <td>${report.jenis || report.type}</td>
        `;
        recentReportsTable.appendChild(row);
      });
    })
    .catch(error => {
      console.error('Error loading reports:', error);
      // Fallback ke data mock
      const recentReportsTable = document.getElementById('recentReportsTable');
      recentReportsTable.innerHTML = '';
      mockReports.slice(0, 3).forEach(report => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${report.date}</td>
          <td>${report.user}</td>
          <td>${report.type}</td>
        `;
        recentReportsTable.appendChild(row);
      });
      document.getElementById('newReports').textContent = mockReports.filter(r => r.status === 'Baru').length;
    });
}

// Fungsi untuk mengirim request ke API dengan token autentikasi
function fetchData(url, method, data = null) {
  const token = localStorage.getItem('token');
  if (!token) {
    console.error('Token tidak ditemukan. Silakan login kembali.');
    // Redirect ke halaman login jika tidak ada token
    window.location.href = 'index.html';
    return Promise.reject('Token tidak ditemukan');
  }
  
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  const options = {
    method: method,
    headers: headers
  };

  if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    options.body = JSON.stringify(data);
  }

  return fetch(url, options)
    .then(response => {
      // Log response status untuk debugging
      console.debug(`API Response: ${url} - Status: ${response.status}`);
      
      if (!response.ok) {
        // Jika status 401 (Unauthorized), redirect ke halaman login
        if (response.status === 401) {
          localStorage.removeItem('token');
          window.location.href = 'index.html';
          throw new Error('Sesi telah berakhir. Silakan login kembali.');
        }
        
        // Untuk error lainnya, ambil pesan error dari response jika ada
        return response.text().then(errorText => {
          let errorMessage;
          try {
            // Coba parse sebagai JSON jika formatnya JSON
            const errorJson = JSON.parse(errorText);
            errorMessage = errorJson.message || errorJson.error || `Error HTTP: ${response.status}`;
          } catch (e) {
            // Jika bukan JSON, gunakan text mentah atau status code
            errorMessage = errorText || `Error HTTP: ${response.status}`;
          }
          
          // Tampilkan error dari response.status di console
          console.error(`API Error: ${url} - Status: ${response.status}`, errorMessage);
          
          // Buat objek error dengan informasi response untuk debugging
          const error = new Error(errorMessage);
          error.response = {
            status: response.status,
            statusText: response.statusText,
            url: response.url
          };
          throw error;
        });
      }
      
      // Hanya parse JSON jika response sukses
      return response.json();
    })
    .catch(error => {
      // Tangkap error dari fetch atau dari response.text() di atas
      if (!(error instanceof Error)) {
        error = new Error('Terjadi kesalahan saat menghubungi server');
      }
      
      console.error(`Fetch Error: ${url}`, error);
      throw error; // Re-throw error untuk ditangani oleh caller
    });
}

function displayUsersData() {
  const usersTable = document.getElementById('usersTable');
  usersTable.innerHTML = '';
  
  // Dapatkan role pengguna dari localStorage
  const currentUserRole = localStorage.getItem('userRole') || 'user';
  
  // Tambahkan console.log untuk debugging
  console.log('Current User Role:', localStorage.getItem('userRole'));
  
  // Coba ambil data dari API
  fetchData('/api/users', 'GET')
    .then(users => {
      console.debug('Data users berhasil dimuat:', users);
      // Jika berhasil, gunakan data dari API
      users.forEach(user => {
        if (user.role === 'admin' && currentUserRole !== 'superadmin') return;
        if (user.role === 'superadmin' && currentUserRole !== 'superadmin') return;
        
        const row = document.createElement('tr');
        row.dataset.userId = user.id;
        
        // Tentukan apakah tombol aksi harus ditampilkan berdasarkan role
        const showActions = ['admin', 'superadmin'].includes(currentUserRole);
        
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
            ${showActions ? `
              <button class="btn btn-sm btn-outline-primary me-1 edit-user-btn"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-sm btn-outline-danger delete-user-btn"><i class="bi bi-trash"></i></button>
            ` : '<span class="text-muted">Tidak ada akses</span>'}
          </td>
        `;
        usersTable.appendChild(row);
      });
      
      // Tambahkan event listener untuk tombol edit dan delete jika pengguna memiliki akses
      if (['admin', 'superadmin'].includes(currentUserRole)) {
        addUserActionListeners();
      }
    })
    .catch(error => {
      console.error('Error loading users:', error);
      // Fallback ke data mock jika API gagal
      mockUsers.forEach(user => {
        if (user.role === 'admin' && currentUserRole !== 'superadmin') return;
        if (user.role === 'superadmin' && currentUserRole !== 'superadmin') return;
        
        const row = document.createElement('tr');
        row.dataset.userId = user.id;
        
        // Tentukan apakah tombol aksi harus ditampilkan berdasarkan role
        const showActions = ['admin', 'superadmin'].includes(currentUserRole);
        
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
            ${showActions ? `
              <button class="btn btn-sm btn-outline-primary me-1 edit-user-btn"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-sm btn-outline-danger delete-user-btn"><i class="bi bi-trash"></i></button>
            ` : '<span class="text-muted">Tidak ada akses</span>'}
          </td>
        `;
        usersTable.appendChild(row);
      });
      
      // Tambahkan event listener untuk tombol edit dan delete jika pengguna memiliki akses
      if (currentUserRole === 'superadmin' || currentUserRole === 'admin') {
        addUserActionListeners();
      }
    });
}


// Fungsi untuk menambahkan event listener ke tombol aksi user
function addUserActionListeners() {
  // Event listener untuk tombol edit user
  document.querySelectorAll('.edit-user-btn').forEach(button => {
    button.addEventListener('click', function() {
      const userId = this.closest('tr').dataset.userId;
      console.debug('Edit user clicked for ID:', userId);
      // Implementasi edit user
      fetchData(`/api/users/${userId}`, 'GET')
        .then(user => {
          // Isi form edit dengan data user
          document.getElementById('editUserId').value = user.id;
          document.getElementById('editUserName').value = user.name;
          document.getElementById('editUserEmail').value = user.email;
          document.getElementById('editUserLocation').value = user.location;
          document.getElementById('editUserRole').value = user.role;
          
          // Tampilkan modal edit
          const editUserModal = new bootstrap.Modal(document.getElementById('editUserModal'));
          editUserModal.show();
        })
        .catch(error => {
          console.error('Error fetching user details:', error);
          alert('Gagal mengambil data user. Silakan coba lagi.');
        });
    });
  });
  
  // Event listener untuk tombol delete user
  document.querySelectorAll('.delete-user-btn').forEach(button => {
    button.addEventListener('click', function() {
      const userId = this.closest('tr').dataset.userId;
      console.debug('Delete user clicked for ID:', userId);
      
      if (confirm('Apakah Anda yakin ingin menghapus user ini?')) {
        fetchData(`/api/users/${userId}`, 'DELETE')
          .then(response => {
            console.debug('User deleted successfully:', response);
            alert('User berhasil dihapus!');
            // Refresh data
            displayUsersData();
          })
          .catch(error => {
            console.error('Error deleting user:', error);
            alert('Gagal menghapus user. Silakan coba lagi.');
          });
      }
    });
  });
}

function displayScheduleData() {
    console.log('Menampilkan data jadwal...');
    const scheduleTable = document.getElementById('scheduleTable');
    scheduleTable.innerHTML = '';
  
    // Ambil info user dari localStorage
    const currentUserRole = localStorage.getItem('userRole') || 'user';
    const currentUserId = localStorage.getItem('userId');
  
    // Tentukan endpoint berdasarkan role
    let endpoint = '/api/jadwal';
    if (currentUserRole === 'user') {
      endpoint = '/api/jadwal/user';
    } else if (currentUserRole === 'admin') {
      endpoint = '/api/jadwal'; // jika backend belum punya /admin/:id
    }
  
    console.debug('Mengambil data jadwal dari endpoint:', endpoint);
  
    fetchData(endpoint, 'GET')
      .then(schedules => {
        console.debug('Jumlah jadwal diterima:', schedules.length);
  
        if (schedules.length === 0) {
          scheduleTable.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Tidak ada data jadwal</td></tr>';
          return;
        }
  
        schedules.forEach(schedule => {
          const row = document.createElement('tr');
          row.dataset.scheduleId = schedule.id;
  
          const showActions = ['admin', 'superadmin'].includes(currentUserRole);
  
          row.innerHTML = `
            <td>${schedule.tanggal || schedule.date}</td>
            <td>${schedule.waktu || schedule.time}</td>
            <td>${schedule.lokasi || schedule.location}</td>
            <td>${schedule.User?.name || schedule.user || '-'}</td>
            <td>
              <span class="badge bg-${schedule.status === 'Terjadwal' ? 'warning' : 'success'}">
                ${schedule.status}
              </span>
            </td>
            <td>
              ${showActions ? `
                <button class="btn btn-sm btn-outline-primary me-1 edit-schedule-btn" data-id="${schedule.id}">
                  <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger me-1 delete-schedule-btn" data-id="${schedule.id}">
                  <i class="bi bi-trash"></i>
                </button>
                <button class="btn btn-sm btn-outline-success me-1 complete-schedule-btn" data-id="${schedule.id}">
                  <i class="bi bi-check-circle"></i>
                </button>
              ` : '<span class="text-muted">Tidak ada akses</span>'}
            </td>
          `;
  
          scheduleTable.appendChild(row);
        });
        
        console.log('Tombol CRUD berhasil dirender dalam displayScheduleData()');
  
        // Tambahkan event listener jika perlu
        addScheduleActionListeners();
      })
      .catch(error => {
        console.error('Gagal memuat data jadwal:', error);
        scheduleTable.innerHTML = `<tr><td colspan="6" class="text-danger">Gagal memuat data jadwal: ${error.message}</td></tr>`;
      });
  
  
  
  

  // Populate user dropdown in schedule form
  fetchData('/api/users', 'GET')
    .then(users => {
      const scheduleUserSelect = document.getElementById('scheduleUser');
      if (scheduleUserSelect) {
        scheduleUserSelect.innerHTML = '';
        users.filter(user => user.role === 'user').forEach(user => {
          const option = document.createElement('option');
          option.value = user.id;
          option.textContent = user.name;
          scheduleUserSelect.appendChild(option);
        });
      }
    })
    .catch(error => {
      console.error('Error loading users for dropdown:', error);
      alert('Gagal memuat data pengguna untuk dropdown. Silakan coba lagi nanti.');
    });
}


// Fungsi untuk menambahkan event listener ke tombol aksi jadwal
function addScheduleActionListeners() {
  console.log('Menambahkan event listener ke tombol aksi jadwal...');
  
  // Event listener untuk tombol edit jadwal
  document.querySelectorAll('.edit-schedule-btn').forEach(button => {
    button.addEventListener('click', function() {
      const id = this.getAttribute('data-id');
      console.log('Klik edit dengan ID:', id);
      window.editSchedule(id);
    });
  });
  
  // Event listener untuk tombol delete jadwal
  document.querySelectorAll('.delete-schedule-btn').forEach(button => {
    button.addEventListener('click', function() {
      const id = this.getAttribute('data-id');
      window.deleteSchedule(id);
    });
  });
  
  // Event listener untuk tombol complete jadwal
  document.querySelectorAll('.complete-schedule-btn').forEach(button => {
    button.addEventListener('click', function() {
      const id = this.getAttribute('data-id');
      window.markAsCompleted(id);
    });
  });
}

// Fungsi untuk memuat daftar pengguna dari API endpoint /api/users
function loadUserOptions() {
  console.log('Memuat daftar pengguna untuk dropdown...');
  return fetchData('/api/users', 'GET')
    .then(users => {
      const editScheduleUserSelect = document.getElementById('editScheduleUser');
      if (editScheduleUserSelect) {
        editScheduleUserSelect.innerHTML = '';
        users.filter(user => user.role === 'user').forEach(user => {
          const option = document.createElement('option');
          option.value = user.id;
          option.textContent = user.name;
          editScheduleUserSelect.appendChild(option);
        });
      }
      return users;
    })
    .catch(error => {
      console.error('Error loading users for dropdown:', error);
      showToast('Gagal memuat data pengguna untuk dropdown. Silakan coba lagi nanti.', 'warning');
      return [];
    });
}

// Fungsi handler untuk tombol aksi jadwal - didefinisikan di global scope
// Fungsi ini akan dipanggil dari event listener
window.editSchedule = function(id) {
  console.log('Edit jadwal dengan ID:', id);
  
  // Memuat daftar pengguna terlebih dahulu
  loadUserOptions()
    .then(() => {
      // Setelah daftar pengguna dimuat, ambil detail jadwal
      return fetchData(`/api/jadwal/${id}`, 'GET');
    })
    .then(schedule => {
      // Isi form edit dengan data jadwal
      document.getElementById('editScheduleId').value = schedule.id;
      document.getElementById('editScheduleDate').value = schedule.tanggal || schedule.date;
      document.getElementById('editScheduleTime').value = schedule.waktu || schedule.time;
      document.getElementById('editScheduleLocation').value = schedule.lokasi || schedule.location;
      document.getElementById('editScheduleUser').value = schedule.userId;
      document.getElementById('editScheduleStatus').value = schedule.status;
      
      // Tampilkan modal edit
      const editScheduleModal = new bootstrap.Modal(document.getElementById('editScheduleModal'));
      editScheduleModal.show();
    })
    .catch(error => {
      console.error('Error fetching schedule details:', error);
      showToast('Gagal mengambil data jadwal. Silakan coba lagi.', 'danger');
    });
};

window.deleteSchedule = function(id) {
  console.log('Hapus jadwal dengan ID:', id);
  // Kirim DELETE ke API
  if (confirm('Apakah Anda yakin ingin menghapus jadwal ini?')) {
    fetchData(`/api/jadwal/${id}`, 'DELETE')
      .then(response => {
        console.debug('Jadwal deleted successfully:', response);
        alert('Jadwal berhasil dihapus!');
        // Refresh data
        displayScheduleData();
      })
      .catch(error => {
        console.error('Error deleting schedule:', error);
        alert('Gagal menghapus jadwal. Silakan coba lagi.');
      });
  }
};

window.markAsCompleted = function(id) {
  console.log('Tandai selesai jadwal dengan ID:', id);
  // Kirim PATCH status ke API
  if (confirm('Apakah Anda yakin ingin menandai jadwal ini sebagai selesai?')) {
    fetchData(`/api/jadwal/${id}`, 'PATCH', { status: 'Selesai' })
      .then(response => {
        console.debug('Jadwal marked as completed:', response);
        alert('Status jadwal berhasil diperbarui!');
        // Refresh data
        displayScheduleData();
        // Refresh data dashboard juga
        displayDashboardData();
      })
      .catch(error => {
        console.error('Error updating schedule status:', error);
        alert('Gagal memperbarui status jadwal. Silakan coba lagi.');
      });
  }
};


// Fungsi handler untuk tombol aksi laporan
function editReport(id) {
  console.log('Edit laporan:', id);
  // Implementasi edit laporan
  fetchData(`/api/laporan/${id}`, 'GET')
    .then(report => {
      // Isi form edit dengan data laporan
      document.getElementById('editReportId').value = report.id;
      document.getElementById('editReportType').value = report.judul || report.jenis || report.type;
      document.getElementById('editReportDescription').value = report.deskripsi || report.description;
      document.getElementById('editReportStatus').value = report.status;
      
      // Tampilkan modal edit
      const editReportModal = new bootstrap.Modal(document.getElementById('editReportModal'));
      editReportModal.show();
    })
    .catch(error => {
      console.error('Error fetching report details:', error);
      alert('Gagal mengambil data laporan. Silakan coba lagi.');
    });
}

function deleteReport(id) {
  console.log('Hapus laporan:', id);
  // Kirim DELETE ke API
  if (confirm('Apakah Anda yakin ingin menghapus laporan ini?')) {
    fetchData(`/api/laporan/${id}`, 'DELETE')
      .then(response => {
        console.debug('Laporan deleted successfully:', response);
        alert('Laporan berhasil dihapus!');
        // Refresh data
        displayReportsData();
      })
      .catch(error => {
        console.error('Error deleting report:', error);
        alert('Gagal menghapus laporan. Silakan coba lagi.');
      });
  }
}

function processReport(id) {
  console.log('Proses laporan:', id);
  const currentStatus = document.querySelector(`tr[data-report-id="${id}"] td:nth-child(5) span`).textContent.trim();
  const statusMap = { 'Pending': 'process', 'Diproses': 'resolved' };
  const displayMap = { 'pending': 'Diproses', 'process': 'Selesai' };
  const backendStatus = statusMap[currentStatus] || 'resolved';
  const displayStatus = displayMap[backendStatus] || 'Selesai';

  if (confirm(`Apakah Anda yakin ingin mengubah status laporan menjadi "${displayStatus}"?`)) {
    fetchData(`/api/laporan/${id}/status`, 'PUT', { status: backendStatus })
      .then(response => {
        console.debug('Laporan status updated:', response);
        alert('Status laporan berhasil diperbarui!');
        // Refresh data
        displayReportsData();
      })
      .catch(error => {
        console.error('Error updating report status:', error);
        alert('Gagal memperbarui status laporan. Silakan coba lagi.');
      });
  }
}

// Fungsi untuk menambahkan event listener ke tombol aksi jadwal
function addScheduleActionListeners() {
  console.log('Menambahkan event listener ke tombol aksi jadwal...');
  
  // Event listener untuk tombol edit jadwal
  document.querySelectorAll('.edit-schedule-btn').forEach(button => {
    button.removeEventListener('click', handleEditSchedule); // Hapus event listener lama jika ada
    button.addEventListener('click', handleEditSchedule);
  });
  
  // Event listener untuk tombol delete jadwal
  document.querySelectorAll('.delete-schedule-btn').forEach(button => {
    button.removeEventListener('click', handleDeleteSchedule); // Hapus event listener lama jika ada
    button.addEventListener('click', handleDeleteSchedule);
  });
  
  // Event listener untuk tombol tandai selesai jadwal
  document.querySelectorAll('.complete-schedule-btn').forEach(button => {
    button.removeEventListener('click', handleCompleteSchedule); // Hapus event listener lama jika ada
    button.addEventListener('click', handleCompleteSchedule);
  });
}

// Handler untuk tombol edit jadwal
function handleEditSchedule() {
  const scheduleId = this.getAttribute('data-id');
  console.log('Edit jadwal dengan ID:', scheduleId);
  
  // Panggil fungsi global
  window.editSchedule(scheduleId);
}

// Handler untuk tombol delete jadwal
function handleDeleteSchedule() {
  const scheduleId = this.getAttribute('data-id');
  console.log('Hapus jadwal dengan ID:', scheduleId);
  
  // Panggil fungsi global
  window.deleteSchedule(scheduleId);
}

// Handler untuk tombol tandai selesai jadwal
function handleCompleteSchedule() {
  const scheduleId = this.getAttribute('data-id');
  console.log('Tandai selesai jadwal dengan ID:', scheduleId);
  
  // Panggil fungsi global
  window.markAsCompleted(scheduleId);
}


function displayReportsData() {
  const reportsTable = document.getElementById('reportsTable');
  reportsTable.innerHTML = '';
  
  // Dapatkan role pengguna dari localStorage
  const currentUserRole = localStorage.getItem('userRole') || 'user';
  const currentUserId = localStorage.getItem('userId');
  
  // Tentukan endpoint API berdasarkan role
  let endpoint = '/api/laporan';
  if (currentUserRole === 'user') {
    endpoint = '/api/laporan/user';
  } else if (currentUserRole === 'admin') {
    // Admin melihat laporan berdasarkan userId mereka
    endpoint = `/api/laporan/admin/${currentUserId}`;
  }
  
  // Coba ambil data dari API
  fetchData(endpoint, 'GET')
    .then(reports => {
      console.debug('Data laporan berhasil dimuat:', reports);
      // Jika berhasil, gunakan data dari API
      reports.forEach(report => {
        const row = document.createElement('tr');
        row.dataset.reportId = report.id;
        
        // Tentukan apakah tombol aksi harus ditampilkan berdasarkan role
        const showActions = currentUserRole === 'superadmin' || currentUserRole === 'admin';
        
        row.innerHTML = `
          <td>${report.tanggalLaporan || report.date}</td>
          <td>${report.User ? report.User.name : report.user}</td>
          <td>${report.judul || report.jenis || report.type}</td>
          <td>${report.deskripsi || report.description}</td>
          <td>
            <span class="badge bg-${(report.status === 'pending' || report.status === 'Baru') ? 'danger' : (report.status === 'process' || report.status === 'Diproses') ? 'warning' : 'success'}">
              ${({ 'pending': 'Pending', 'process': 'Diproses', 'resolved': 'Selesai' })[report.status] || report.status}
            </span>
          </td>
          <td>
            ${showActions ? `
              <button class="btn btn-sm btn-outline-primary me-1" onclick="editReport(${report.id})"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-sm btn-outline-danger me-1" onclick="deleteReport(${report.id})"><i class="bi bi-trash"></i></button>
              <button class="btn btn-sm btn-outline-success me-1" onclick="processReport(${report.id})"><i class="bi bi-check-circle"></i></button>
            ` : '<span class="text-muted">Tidak ada akses</span>'}
          </td>
        `;
        reportsTable.appendChild(row);
      });
      
      // Tambahkan event listener untuk tombol edit dan proses
      addReportActionListeners();
    })
    .catch(error => {
      console.error('Error loading reports:', error);
      alert('Gagal memuat data laporan. Silakan coba lagi nanti.');
      // Tidak ada fallback ke data mock lagi
    });
}

// Fungsi untuk menambahkan event listener ke tombol aksi laporan
function addReportActionListeners() {
  // Event listener untuk tombol edit laporan
  document.querySelectorAll('.edit-report-btn').forEach(button => {
    button.addEventListener('click', function() {
      const reportId = this.closest('tr').dataset.reportId;
      console.debug('Edit laporan clicked for ID:', reportId);
      
      // Dapatkan role pengguna dari localStorage
      const currentUserRole = localStorage.getItem('userRole') || 'user';
      const currentUserId = localStorage.getItem('userId');
      
      // Implementasi edit laporan
      fetchData(`/api/laporan/${reportId}`, 'GET')
        .then(report => {
          // Validasi izin akses
          if (currentUserRole !== 'superadmin' && 
              currentUserRole !== 'admin' && 
              (currentUserRole === 'user' && report.userId != currentUserId)) {
            alert('Anda tidak memiliki izin untuk mengedit laporan ini.');
            return;
          }
          
          // Isi form edit dengan data laporan
          document.getElementById('editReportId').value = report.id;
          document.getElementById('editReportType').value = report.judul || report.jenis || report.type;
          document.getElementById('editReportDescription').value = report.deskripsi || report.description;
          document.getElementById('editReportStatus').value = report.status;
          
          // Tampilkan modal edit
          const editReportModal = new bootstrap.Modal(document.getElementById('editReportModal'));
          editReportModal.show();
        })
        .catch(error => {
          console.error('Error fetching report details:', error);
          alert('Gagal mengambil data laporan. Silakan coba lagi.');
        });
    });
  });
  
  // Event listener untuk tombol proses laporan
  document.querySelectorAll('.process-report-btn').forEach(button => {
    button.addEventListener('click', function() {
      const reportId = this.closest('tr').dataset.reportId;
      console.debug('Process report clicked for ID:', reportId);
      
      // Dapatkan role pengguna dari localStorage
      const currentUserRole = localStorage.getItem('userRole') || 'user';
      const currentUserId = localStorage.getItem('userId');
      
      // Validasi izin akses sebelum memproses
      fetchData(`/api/laporan/${reportId}`, 'GET')
        .then(report => {
          if (currentUserRole !== 'superadmin' && 
              currentUserRole !== 'admin' && 
              (currentUserRole === 'user' && report.userId != currentUserId)) {
            alert('Anda tidak memiliki izin untuk memproses laporan ini.');
            return;
          }
          
          if (confirm('Apakah Anda yakin ingin memproses laporan ini?')) {
            // Update status laporan menjadi 'Diproses' atau 'Selesai'
            const newStatus = report.status === 'Baru' ? 'Diproses' : 'Selesai';
            fetchData(`/api/laporan/${reportId}`, 'PUT', { status: newStatus })
              .then(response => {
                console.debug('Laporan updated successfully:', response);
                alert('Status laporan berhasil diperbarui!');
                // Refresh data
                displayReportsData();
              })
              .catch(error => {
                console.error('Error updating report status:', error);
                alert('Gagal memperbarui status laporan. Silakan coba lagi.');
              });
          }
        })
        .catch(error => {
          console.error('Error fetching report details for process:', error);
          alert('Gagal memverifikasi izin. Silakan coba lagi.');
        });
    });
  });
}

// Event listener untuk form tambah dan edit
document.addEventListener('DOMContentLoaded', function() {
  // Validasi login terlebih dahulu
  if (!validateLogin()) return;
  
  // Setup UI berdasarkan role
  setupUserInterface();
  
  // Tampilkan dashboard secara default
  showSection('dashboard');
  
  // Load data untuk dashboard
  displayDashboardData();
  
  // Load data jadwal
  displayScheduleData();
  
  // Load data laporan
  displayReportsData();

  // Event listener untuk navigasi sidebar
  document.querySelectorAll('.sidebar .nav-link').forEach(link => {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      const sectionId = this.getAttribute('href').substring(1);
      if (sectionId && sectionId !== 'index.html') {
        showSection(sectionId);
      }
    });
  });
  
  // Event listener untuk navigasi Kelola Anggota
  const membersLink = document.getElementById('membersLink');
  const membersSection = document.getElementById('membersSection');
  
  if (membersLink && membersSection) {
    membersLink.addEventListener('click', function (e) {
      e.preventDefault();
      
      // Sembunyikan semua section
      document.querySelectorAll('.section-content').forEach(section => {
        section.style.display = 'none';
      });
      
      // Hapus kelas active dari semua link
      document.querySelectorAll('.sidebar .nav-link').forEach(link => {
        link.classList.remove('active');
      });
      
      // Tampilkan section Kelola Anggota
      membersSection.style.display = 'block';
      
      // Tambahkan kelas active ke link Kelola Anggota
      membersLink.classList.add('active');
    });
  }

  // Tombol simpan user baru
  document.getElementById('saveUserBtn').addEventListener('click', function() {
    console.debug('Simpan user baru clicked');
    // Ambil data dari form
    const userData = {
      name: document.getElementById('userName').value,
      email: document.getElementById('userEmail').value,
      password: document.getElementById('userPassword').value,
      location: document.getElementById('userLocation').value,
      role: document.getElementById('userRole').value
    };
    
    // Validasi data
    if (!userData.name || !userData.email || !userData.password) {
      alert('Nama, email, dan password harus diisi!');
      return;
    }
    
    // Kirim data ke API
    fetchData('/api/users', 'POST', userData)
      .then(response => {
        console.debug('User baru berhasil disimpan:', response);
        alert('User baru berhasil disimpan!');
        // Tutup modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('addUserModal'));
        modal.hide();
        // Reset form
        document.getElementById('addUserForm').reset();
        // Refresh data
        displayUsersData();
      })
      .catch(error => {
        console.error('Error saving user:', error);
        alert('Gagal menyimpan user baru. Silakan coba lagi.');
      });
  });

  // Tombol simpan jadwal baru
  document.getElementById('saveScheduleBtn').addEventListener('click', function() {
    console.debug('Simpan jadwal baru clicked');
    // Ambil data dari form
    const scheduleData = {
      tanggal: document.getElementById('scheduleDate').value,
      waktu: document.getElementById('scheduleTime').value,
      lokasi: document.getElementById('scheduleLocation').value,
      userId: document.getElementById('scheduleUser').value,
      status: 'pending' // Sesuaikan dengan enum di model: 'pending', 'completed', 'cancelled'
    };
    
    // Validasi data
    if (!scheduleData.tanggal || !scheduleData.waktu || !scheduleData.lokasi || !scheduleData.userId) {
      alert('Semua field harus diisi!');
      return;
    }
    
    console.debug('Mengirim data jadwal ke API:', scheduleData);
    
    // Kirim data ke API
    fetchData('/api/jadwal', 'POST', scheduleData)
      .then(response => {
        console.debug('Jadwal baru berhasil disimpan:', response);
        alert('Jadwal baru berhasil disimpan!');
        // Tutup modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('addScheduleModal'));
        modal.hide();
        // Reset form
        document.getElementById('addScheduleForm').reset();
        // Refresh data
        displayScheduleData();
        // Refresh data dashboard juga
        displayDashboardData();
      })
      .catch(error => {
        console.error('Error saving schedule:', error);
        alert('Gagal menyimpan jadwal baru. Silakan coba lagi.');
      });
  });

  // Tombol simpan admin baru
  document.getElementById('saveAdminBtn').addEventListener('click', function() {
    console.debug('Simpan admin baru clicked');
    // Ambil data dari form
    const adminData = {
      name: document.getElementById('adminName').value,
      email: document.getElementById('adminEmail').value,
      password: document.getElementById('adminPassword').value,
      location: document.getElementById('adminLocation').value,
      role: 'admin'
    };
    
    // Validasi data
    if (!adminData.name || !adminData.email || !adminData.password) {
      alert('Nama, email, dan password harus diisi!');
      return;
    }
    
    // Kirim data ke API
    fetchData('/api/users', 'POST', adminData)
      .then(response => {
        console.debug('Admin baru berhasil disimpan:', response);
        alert('Admin baru berhasil disimpan!');
        // Tutup modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('addAdminModal'));
        modal.hide();
        // Reset form
        document.getElementById('addAdminForm').reset();
        // Refresh data
        displayAdminsData();
      })
      .catch(error => {
        console.error('Error saving admin:', error);
        alert('Gagal menyimpan admin baru. Silakan coba lagi.');
      });
  });
  
  // Tombol simpan pengaturan sistem
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener('click', function() {
      console.debug('Simpan pengaturan sistem clicked');
      // Simulasi penyimpanan pengaturan
      alert('Pengaturan sistem berhasil disimpan!');
    });
  }
  
  // Tombol simpan tugas admin
  const saveTaskBtn = document.getElementById('saveTaskBtn');
  if (saveTaskBtn) {
    saveTaskBtn.addEventListener('click', function() {
      console.debug('Simpan tugas admin clicked');
      const taskData = {
        adminId: parseInt(document.getElementById('taskAdmin').value),
        area: document.getElementById('taskArea').value,
        description: document.getElementById('taskDescription').value || ''
      };
      if (!taskData.adminId || !taskData.area) {
        alert('Admin dan area harus diisi!');
        return;
      }
      fetchData('/api/admin-tasks', 'POST', taskData)
        .then(response => {
          console.debug('Tugas admin berhasil disimpan:', response);
          alert('Tugas admin berhasil ditetapkan!');
          const modal = bootstrap.Modal.getInstance(document.getElementById('assignTaskModal'));
          modal.hide();
          document.getElementById('assignTaskForm').reset();
          displaySystemData();
        })
        .catch(error => {
          console.error('Error saving task:', error);
          alert('Gagal menyimpan tugas. Silakan coba lagi.');
        });
    });
  }

  // Tombol simpan edit tugas admin
  const saveEditTaskBtn = document.getElementById('saveEditTaskBtn');
  if (saveEditTaskBtn) {
    saveEditTaskBtn.addEventListener('click', function() {
      const taskId = document.getElementById('editTaskId').value;
      const taskData = {
        area: document.getElementById('editTaskArea').value,
        description: document.getElementById('editTaskDescription').value || ''
      };
      if (!taskData.area) {
        alert('Area harus diisi!');
        return;
      }
      fetchData(`/api/admin-tasks/${taskId}`, 'PUT', taskData)
        .then(response => {
          console.debug('Tugas admin berhasil diupdate:', response);
          alert('Tugas admin berhasil diperbarui!');
          const modal = bootstrap.Modal.getInstance(document.getElementById('editTaskModal'));
          modal.hide();
          displaySystemData();
        })
        .catch(error => {
          console.error('Error updating task:', error);
          alert('Gagal memperbarui tugas. Silakan coba lagi.');
        });
    });
  }

  // Tombol tambah anggota
  const addMemberBtn = document.getElementById('addMemberBtn');
  if (addMemberBtn) {
    addMemberBtn.addEventListener('click', function() {
      showAddMemberModal();
    });
  }

  // Tombol simpan anggota
  const saveMemberBtn = document.getElementById('saveMemberBtn');
  if (saveMemberBtn) {
    saveMemberBtn.addEventListener('click', function() {
      addMember();
    });
  }

  // Tambahkan tombol untuk beralih role (hanya untuk demo)
  const switchRoleBtn = document.createElement('button');
  switchRoleBtn.className = 'btn btn-sm btn-outline-light mt-3';
  switchRoleBtn.textContent = 'Switch Role (Demo)';
  switchRoleBtn.addEventListener('click', switchRole);
  document.querySelector('.sidebar .text-center').appendChild(switchRoleBtn);
  
  // Event listener untuk tombol logout
  document.getElementById('logoutBtn').addEventListener('click', function(e) {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html#login';
  });
});

// ============================================================
// SECURITY DASHBOARD FEATURES
// ============================================================

// State
let sdLogPage = 1;
let sdLogTotalPages = 1;

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function sevClass(s) {
  return ({ critical: 'text-bg-danger', error: 'text-bg-danger', warn: 'text-bg-warning', info: 'text-bg-info' })[s] || 'text-bg-info';
}

function toast(msg, type) {
  const el = document.createElement('div');
  el.className = 'alert alert-' + (type === 'error' ? 'danger' : 'success') + ' position-fixed bottom-0 end-0 m-3';
  el.style.zIndex = '9999';
  el.style.minWidth = '250px';
  el.innerHTML = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ============================================================
// SECURITY API HELPER
// ============================================================
async function secApi(path, opts) {
  const token = localStorage.getItem('token');
  const r = await fetch(path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token,
      ...(opts && opts.headers ? opts.headers : {})
    },
    credentials: 'include'
  });
  if (r.status === 401 || r.status === 403) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html#login';
    return null;
  }
  return r.json();
}

// ============================================================
// SECURITY LOGS
// ============================================================
async function loadSecurityLogs() {
  const event = document.getElementById('sdFilterEvent').value;
  const severity = document.getElementById('sdFilterSeverity').value;
  const ip = document.getElementById('sdFilterIP').value;
  let url = '/api/security/logs?page=' + sdLogPage + '&limit=20';
  if (event) url += '&event=' + encodeURIComponent(event);
  if (severity) url += '&severity=' + encodeURIComponent(severity);
  if (ip) url += '&ip=' + encodeURIComponent(ip);
  try {
    const d = await secApi(url);
    if (!d) return;
    sdLogTotalPages = d.totalPages || 1;
    document.getElementById('sdLogCount').textContent = d.total + ' total';
    document.getElementById('sdPageInfo').textContent = 'Hal ' + d.page + ' / ' + d.totalPages;
    document.getElementById('prevLogBtn').disabled = d.page <= 1;
    document.getElementById('nextLogBtn').disabled = d.page >= d.totalPages;
    const tbody = document.getElementById('sdLogsBody');
    if (!d.logs || !d.logs.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted"><i class="bi bi-shield-check me-2"></i>Tidak ada log</td></tr>';
      return;
    }
    tbody.innerHTML = d.logs.map(function(l) {
      var detail = '';
      try { var p = JSON.parse(l.details || '{}'); detail = Object.values(p).slice(0, 2).join(', '); } catch(e) {}
      return '<tr>' +
        '<td style="white-space:nowrap;font-size:.8rem;">' + new Date(l.createdAt).toLocaleString('id') + '</td>' +
        '<td><span class="badge ' + sevClass('info') + '" style="font-size:.75rem;">' + escapeHtml(l.event) + '</span></td>' +
        '<td style="font-size:.85rem;">' + escapeHtml(l.action) + '</td>' +
        '<td><span class="badge bg-light text-dark border" style="font-family:monospace;font-size:.8rem;">' + escapeHtml(l.ip || '—') + '</span></td>' +
        '<td style="font-size:.85rem;">' + (l.userId || '—') + '</td>' +
        '<td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.8rem;" title="' + escapeHtml(detail) + '">' + escapeHtml(detail) + '</td>' +
        '<td><span class="badge ' + sevClass(l.severity) + '" style="font-size:.75rem;">' + escapeHtml(l.severity) + '</span></td>' +
        '</tr>';
    }).join('');
  } catch (e) {
    console.error(e);
    document.getElementById('sdLogsBody').innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Gagal memuat log</td></tr>';
  }
}

function prevLogPage() {
  if (sdLogPage > 1) { sdLogPage--; loadSecurityLogs(); }
}

function nextLogPage() {
  if (sdLogPage < sdLogTotalPages) { sdLogPage++; loadSecurityLogs(); }
}

function clearLogFilters() {
  document.getElementById('sdFilterEvent').value = '';
  document.getElementById('sdFilterSeverity').value = '';
  document.getElementById('sdFilterIP').value = '';
  sdLogPage = 1;
  loadSecurityLogs();
}

// ============================================================
// THREATS
// ============================================================
async function loadThreats() {
  try {
    const d = await secApi('/api/security/threats');
    if (!d) return;

    // Permanently blocked
    var blockedEl = document.getElementById('sdBlockedIPList');
    if (!d.permanentlyBlocked || !d.permanentlyBlocked.length) {
      blockedEl.innerHTML = '<div class="text-center text-muted py-3"><i class="bi bi-check-circle me-2"></i>Tidak ada IP diblokir</div>';
    } else {
      blockedEl.innerHTML = d.permanentlyBlocked.map(function(ip) {
        return '<div class="d-flex justify-content-between align-items-center p-2 border-bottom"><span class="badge bg-light text-dark border" style="font-family:monospace;">' + escapeHtml(ip) + '</span><button class="btn btn-sm btn-outline-success" onclick="unblockIP(\'' + escapeHtml(ip) + '\')">Unblock</button></div>';
      }).join('');
    }

    // Temporarily blocked
    var tempEl = document.getElementById('sdTempBlockedList');
    if (!d.temporarilyBlocked || !d.temporarilyBlocked.length) {
      tempEl.innerHTML = '<div class="text-center text-muted py-3"><i class="bi bi-check-circle me-2"></i>Tidak ada</div>';
    } else {
      tempEl.innerHTML = d.temporarilyBlocked.map(function(t) {
        return '<div class="d-flex justify-content-between align-items-center p-2 border-bottom"><div><span class="badge bg-light text-dark border" style="font-family:monospace;">' + escapeHtml(t.ip) + '</span><div style="font-size:.75rem;color:#6c757d;margin-top:4px;">Sampai: ' + new Date(t.blockedUntil).toLocaleString('id') + '</div></div><button class="btn btn-sm btn-outline-success" onclick="unblockIP(\'' + escapeHtml(t.ip) + '\')">Unblock</button></div>';
      }).join('');
    }

    // High risk
    var hrBody = document.getElementById('sdHighRiskBody');
    if (!d.highRiskIPs || !d.highRiskIPs.length) {
      hrBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3"><i class="bi bi-shield-check me-2"></i>Tidak ada</td></tr>';
    } else {
      hrBody.innerHTML = d.highRiskIPs.map(function(r) {
        return '<tr><td><span class="badge bg-light text-dark border" style="font-family:monospace;">' + escapeHtml(r.ip) + '</span></td><td><span style="color:#dc3545;font-weight:600;">' + r.score + '</span></td><td>' + r.requestCount + '</td><td>' + r.uniquePaths + '</td><td><button class="btn btn-sm btn-danger" onclick="blockIPDirect(\'' + escapeHtml(r.ip) + '\')">Block</button></td></tr>';
      }).join('');
    }

    // Failed logins by IP
    var flBody = document.getElementById('sdFailedLoginBody');
    var flEntries = Object.entries(d.failedLoginsByIP || {}).sort(function(a, b) { return b[1] - a[1]; });
    if (!flEntries.length) {
      flBody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3"><i class="bi bi-check-circle me-2"></i>Aman</td></tr>';
    } else {
      flBody.innerHTML = flEntries.map(function(e) {
        return '<tr><td><span class="badge bg-light text-dark border" style="font-family:monospace;">' + escapeHtml(e[0]) + '</span></td><td><span style="color:#dc3545;">' + e[1] + '</span></td><td><button class="btn btn-sm btn-danger" onclick="blockIPDirect(\'' + escapeHtml(e[0]) + '\')">Block</button></td></tr>';
      }).join('');
    }

    // WAF blocks by IP
    var wfBody = document.getElementById('sdWafBlockBody');
    var wfEntries = Object.entries(d.wafBlocksByIP || {}).sort(function(a, b) { return b[1] - a[1]; });
    if (!wfEntries.length) {
      wfBody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3"><i class="bi bi-check-circle me-2"></i>Aman</td></tr>';
    } else {
      wfBody.innerHTML = wfEntries.map(function(e) {
        return '<tr><td><span class="badge bg-light text-dark border" style="font-family:monospace;">' + escapeHtml(e[0]) + '</span></td><td><span style="color:#ffc107;">' + e[1] + '</span></td><td><button class="btn btn-sm btn-danger" onclick="blockIPDirect(\'' + escapeHtml(e[0]) + '\')">Block</button></td></tr>';
      }).join('');
    }
  } catch (e) {
    console.error(e);
    toast('Gagal memuat data threats', 'error');
  }
}

function showBlockForm() {
  var modal = new bootstrap.Modal(document.getElementById('blockIPModal'));
  modal.show();
}

async function blockIP() {
  var ip = document.getElementById('sdBlockIPInput').value;
  var reason = document.getElementById('sdBlockIPReason').value;
  if (!ip) { toast('Masukkan IP address', 'error'); return; }
  try {
    await secApi('/api/security/block-ip', { method: 'POST', body: JSON.stringify({ ip: ip, reason: reason }) });
    bootstrap.Modal.getInstance(document.getElementById('blockIPModal')).hide();
    document.getElementById('sdBlockIPInput').value = '';
    document.getElementById('sdBlockIPReason').value = '';
    toast('IP ' + ip + ' berhasil diblokir', 'success');
    loadThreats();
  } catch (e) {
    toast('Gagal memblokir IP', 'error');
  }
}

async function blockIPDirect(ip) {
  if (!confirm('Block IP ' + ip + '?')) return;
  try {
    await secApi('/api/security/block-ip', { method: 'POST', body: JSON.stringify({ ip: ip, reason: 'Manual block from admin dashboard' }) });
    toast('IP ' + ip + ' berhasil diblokir', 'success');
    loadThreats();
  } catch (e) {
    toast('Gagal memblokir IP', 'error');
  }
}

async function unblockIP(ip) {
  if (!confirm('Unblock IP ' + ip + '?')) return;
  try {
    await secApi('/api/security/block-ip/' + encodeURIComponent(ip), { method: 'DELETE' });
    toast('IP ' + ip + ' berhasil di-unblokir', 'success');
    loadThreats();
  } catch (e) {
    toast('Gagal unblock IP', 'error');
  }
}

// ============================================================
// USER SECURITY
// ============================================================
async function loadUserSecurity() {
  try {
    var users = await secApi('/api/security/users');
    if (!users) return;
    var tbody = document.getElementById('sdUsersBody');
    if (!users || !users.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted"><i class="bi bi-people me-2"></i>Tidak ada user</td></tr>';
      return;
    }
    tbody.innerHTML = users.map(function(u) {
      var roleBadge = u.role === 'superadmin' ? 'text-bg-danger' : u.role === 'admin' ? 'text-bg-warning' : 'text-bg-info';
      var twoFA = u.twoFactorEnabled ? '<span class="badge text-bg-success"><i class="bi bi-shield-check"></i> ON</span>' : '<span class="badge text-bg-warning"><i class="bi bi-shield-x"></i> OFF</span>';
      var status = u.isActive ? '<span class="badge text-bg-success">Aktif</span>' : '<span class="badge text-bg-danger">Nonaktif</span>';
      var locked = u.lockUntil && new Date(u.lockUntil) > new Date();
      var unlockBtn = '<button class="btn btn-sm btn-outline-primary" onclick="unlockUser(' + u.id + ')"' + (!locked ? ' disabled' : '') + '>Unlock</button>';
      return '<tr>' +
        '<td style="font-size:.9rem;">' + escapeHtml(u.name) + '</td>' +
        '<td style="font-size:.85rem;">' + escapeHtml(u.email) + '</td>' +
        '<td><span class="badge ' + roleBadge + '" style="font-size:.75rem;">' + escapeHtml(u.role) + '</span></td>' +
        '<td>' + twoFA + '</td>' +
        '<td style="font-size:.8rem;">' + (u.lastLogin ? new Date(u.lastLogin).toLocaleString('id') : '—') + '</td>' +
        '<td><span class="badge bg-light text-dark border" style="font-family:monospace;font-size:.8rem;">' + escapeHtml(u.lastLoginIP || '—') + '</span></td>' +
        '<td>' + status + '</td>' +
        '<td>' + unlockBtn + '</td>' +
        '</tr>';
    }).join('');
  } catch (e) {
    console.error(e);
    document.getElementById('sdUsersBody').innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted">Gagal memuat data user</td></tr>';
  }
}

async function unlockUser(id) {
  try {
    await secApi('/api/security/unlock-user/' + id, { method: 'POST' });
    toast('Akun berhasil dibuka', 'success');
    loadUserSecurity();
  } catch (e) {
    toast('Gagal membuka kunci akun', 'error');
  }
}

// ============================================================
// VULNERABILITY SCAN
// ============================================================
async function runVulnScan() {
  document.getElementById('sdScoreValue').textContent = '...';
  try {
    var d = await secApi('/api/security/vuln-scan');
    if (!d) return;
    var score = d.score;
    document.getElementById('sdScoreValue').textContent = score;
    document.getElementById('sdScoreGrade').textContent = 'Grade: ' + d.grade;
    document.getElementById('sdScoreGrade').style.color = score >= 80 ? '#198754' : score >= 60 ? '#ffc107' : '#dc3545';
    document.getElementById('sdScanTime').textContent = 'Scan: ' + new Date(d.scannedAt).toLocaleString('id');
    document.getElementById('sdPassedCount').textContent = d.summary.passed;
    document.getElementById('sdWarnCount').textContent = d.summary.warnings;
    document.getElementById('sdCritCount').textContent = d.summary.critical;

    // Draw score ring on canvas
    var canvas = document.getElementById('sdScoreCanvas');
    if (canvas) {
      var ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 140, 140);
      // Track circle
      ctx.beginPath();
      ctx.arc(70, 70, 55, 0, Math.PI * 2);
      ctx.strokeStyle = '#dee2e6';
      ctx.lineWidth = 10;
      ctx.stroke();
      // Fill circle
      var fillColor = score >= 80 ? '#198754' : score >= 60 ? '#ffc107' : '#dc3545';
      var endAngle = (Math.PI * 2 * score) / 100 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(70, 70, 55, -Math.PI / 2, endAngle);
      ctx.strokeStyle = fillColor;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Critical issues
    var critEl = document.getElementById('sdCritIssues');
    if (!d.issues || !d.issues.length) {
      critEl.innerHTML = '<div class="text-center text-muted py-3"><i class="bi bi-shield-check me-2" style="color:#198754;"></i>Tidak ada issue kritis!</div>';
    } else {
      critEl.innerHTML = d.issues.map(function(i) {
        return '<div class="d-flex align-items-start gap-2 p-3 border-bottom"><div class="text-danger fs-5"><i class="bi bi-exclamation-triangle-fill"></i></div><div><div style="font-weight:600;font-size:.9rem;">' + escapeHtml(i.check) + '</div><div style="font-size:.8rem;color:#6c757d;">' + escapeHtml(i.detail) + '</div></div></div>';
      }).join('');
    }

    // Warnings
    document.getElementById('sdWarnIssues').innerHTML = d.warnings && d.warnings.length
      ? d.warnings.map(function(w) {
          return '<div class="d-flex align-items-start gap-2 p-3 border-bottom"><div class="text-warning fs-5"><i class="bi bi-exclamation-circle"></i></div><div><div style="font-weight:600;font-size:.9rem;">' + escapeHtml(w.check) + '</div><div style="font-size:.8rem;color:#6c757d;">' + escapeHtml(w.detail) + '</div></div></div>';
        }).join('')
      : '<div class="text-center text-muted py-3"><i class="bi bi-check-circle me-2" style="color:#198754;"></i>Tidak ada warning</div>';

    // Passed
    document.getElementById('sdPassedIssues').innerHTML = d.passed && d.passed.length
      ? d.passed.map(function(p) {
          return '<div class="d-flex align-items-start gap-2 p-3 border-bottom"><div class="text-success fs-5"><i class="bi bi-check-circle-fill"></i></div><div><div style="font-weight:600;font-size:.9rem;">' + escapeHtml(p.check) + '</div><div style="font-size:.8rem;color:#6c757d;">' + escapeHtml(p.detail) + '</div></div></div>';
        }).join('')
      : '<div class="text-center text-muted py-3">—</div>';

    toast('Scan selesai — Score: ' + score + ' (Grade: ' + d.grade + ')', 'success');
  } catch (e) {
    console.error(e);
    toast('Gagal menjalankan scan', 'error');
    document.getElementById('sdScoreValue').textContent = '—';
  }
}

// Event listener untuk form edit user
document.getElementById('saveEditUserBtn')?.addEventListener('click', function() {
  const userId = document.getElementById('editUserId').value;
  console.debug('Save edit user clicked for ID:', userId);
  
  // Ambil data dari form
  const userData = {
    name: document.getElementById('editUserName').value,
    email: document.getElementById('editUserEmail').value,
    location: document.getElementById('editUserLocation').value,
    role: document.getElementById('editUserRole').value
  };
  
  // Validasi data
  if (!userData.name || !userData.email) {
    alert('Nama dan email harus diisi!');
    return;
  }
  
  // Kirim data ke API
  fetchData(`/api/users/${userId}`, 'PUT', userData)
    .then(response => {
      console.debug('User berhasil diperbarui:', response);
      alert('User berhasil diperbarui!');
      // Tutup modal
      const modal = bootstrap.Modal.getInstance(document.getElementById('editUserModal'));
      modal.hide();
      // Refresh data
      displayUsersData();
    })
    .catch(error => {
      console.error('Error updating user:', error);
      alert('Gagal memperbarui user. Silakan coba lagi.');
    });
});

// Event listener untuk form edit jadwal
document.getElementById('editScheduleForm')?.addEventListener('submit', function(e) {
  e.preventDefault();
  const scheduleId = document.getElementById('editScheduleId').value;
  console.debug('Form edit jadwal submitted for ID:', scheduleId);
  
  // Ambil data dari form
  const scheduleData = {
    tanggal: document.getElementById('editScheduleDate').value,
    waktu: document.getElementById('editScheduleTime').value,
    lokasi: document.getElementById('editScheduleLocation').value,
    userId: document.getElementById('editScheduleUser').value,
    status: document.getElementById('editScheduleStatus').value
  };
  
  // Validasi data
  if (!scheduleData.tanggal || !scheduleData.waktu || !scheduleData.lokasi) {
    alert('Tanggal, waktu, dan lokasi harus diisi!');
    return;
  }
  
  // Kirim data ke API
  fetchData(`/api/jadwal/${scheduleId}`, 'PATCH', scheduleData)
    .then(response => {
      console.debug('Jadwal berhasil diperbarui:', response);
      alert('Jadwal berhasil diperbarui!');
      // Tutup modal
      const modal = bootstrap.Modal.getInstance(document.getElementById('editScheduleModal'));
      modal.hide();
      // Refresh data
      displayScheduleData();
    })
    .catch(error => {
      console.error('Error updating schedule:', error);
      alert('Gagal memperbarui jadwal. Silakan coba lagi.');
    });
});

// Event listener untuk form edit laporan
document.getElementById('saveEditReportBtn')?.addEventListener('click', function() {
  const reportId = document.getElementById('editReportId').value;
  console.debug('Save edit laporan clicked for ID:', reportId);
  
  // Ambil data dari form
  const reportData = {
    judul: document.getElementById('editReportType').value,
    deskripsi: document.getElementById('editReportDescription').value,
    status: document.getElementById('editReportStatus').value
  };
  
  // Validasi data
  if (!reportData.judul || !reportData.deskripsi) {
    alert('Judul dan deskripsi harus diisi!');
    return;
  }
  
  // Kirim data ke API
  fetchData(`/api/laporan/${reportId}`, 'PUT', reportData)
    .then(response => {
      console.debug('Laporan berhasil diperbarui:', response);
      alert('Laporan berhasil diperbarui!');
      // Tutup modal
      const modal = bootstrap.Modal.getInstance(document.getElementById('editReportModal'));
      modal.hide();
      // Refresh data
      displayReportsData();
    })
    .catch(error => {
      console.error('Error updating report:', error);
      alert('Gagal memperbarui laporan. Silakan coba lagi.');
    });
});

function displayAdminsData() {
  const adminsTable = document.getElementById('adminsTable');
  adminsTable.innerHTML = '';
  
  // Coba ambil data dari API
  fetchData('/api/users', 'GET')
    .then(users => {
      console.debug('Data admin berhasil dimuat:', users);
      // Filter hanya admin
      const admins = users.filter(user => user.role === 'admin');
      
      // Jika berhasil, gunakan data dari API
      admins.forEach(admin => {
        const row = document.createElement('tr');
        row.dataset.adminId = admin.id;
        row.innerHTML = `
          <td>${admin.name}</td>
          <td>${admin.email}</td>
          <td>${admin.location}</td>
          <td>
            <button class="btn btn-sm btn-outline-primary me-1 edit-admin-btn"><i class="bi bi-pencil"></i></button>
            <button class="btn btn-sm btn-outline-danger delete-admin-btn"><i class="bi bi-trash"></i></button>
            <button class="btn btn-sm btn-outline-success me-1 assign-task-btn"><i class="bi bi-list-task"></i></button>
          </td>
        `;
        adminsTable.appendChild(row);
      });
      
      // Tambahkan event listener untuk tombol aksi
      addAdminActionListeners();
    })
    .catch(error => {
      console.error('Error loading admins:', error);
      // Fallback ke data mock jika API gagal
      mockUsers.filter(user => user.role === 'admin').forEach(admin => {
        const row = document.createElement('tr');
        row.dataset.adminId = admin.id;
        row.innerHTML = `
          <td>${admin.name}</td>
          <td>${admin.email}</td>
          <td>${admin.location}</td>
          <td>
            <button class="btn btn-sm btn-outline-primary me-1 edit-admin-btn"><i class="bi bi-pencil"></i></button>
            <button class="btn btn-sm btn-outline-danger delete-admin-btn"><i class="bi bi-trash"></i></button>
            <button class="btn btn-sm btn-outline-success me-1 assign-task-btn"><i class="bi bi-list-task"></i></button>
          </td>
        `;
        adminsTable.appendChild(row);
      });
      
      // Tambahkan event listener untuk tombol aksi
      addAdminActionListeners();
    });
}

// Fungsi untuk menambahkan event listener ke tombol aksi admin
function addAdminActionListeners() {
  // Event listener untuk tombol edit admin
  document.querySelectorAll('.edit-admin-btn').forEach(button => {
    button.addEventListener('click', function() {
      const adminId = this.closest('tr').dataset.adminId;
      console.debug('Edit admin clicked for ID:', adminId);
      // Implementasi edit admin
      fetchData(`/api/users/${adminId}`, 'GET')
        .then(admin => {
          // Isi form edit dengan data admin
          document.getElementById('editAdminId').value = admin.id;
          document.getElementById('editAdminName').value = admin.name;
          document.getElementById('editAdminEmail').value = admin.email;
          document.getElementById('editAdminLocation').value = admin.location;
          
          // Tampilkan modal edit
          const editAdminModal = new bootstrap.Modal(document.getElementById('editAdminModal'));
          editAdminModal.show();
        })
        .catch(error => {
          console.error('Error fetching admin details:', error);
          alert('Gagal mengambil data admin. Silakan coba lagi.');
        });
    });
  });
  
  // Event listener untuk tombol delete admin
  document.querySelectorAll('.delete-admin-btn').forEach(button => {
    button.addEventListener('click', function() {
      const adminId = this.closest('tr').dataset.adminId;
      console.debug('Delete admin clicked for ID:', adminId);
      
      if (confirm('Apakah Anda yakin ingin menghapus admin ini?')) {
        fetchData(`/api/users/${adminId}`, 'DELETE')
          .then(response => {
            console.debug('Admin deleted successfully:', response);
            alert('Admin berhasil dihapus!');
            // Refresh data
            displayAdminsData();
          })
          .catch(error => {
            console.error('Error deleting admin:', error);
            alert('Gagal menghapus admin. Silakan coba lagi.');
          });
      }
    });
  });
  
  // Event listener untuk tombol assign task
  document.querySelectorAll('.assign-task-btn').forEach(button => {
    button.addEventListener('click', function() {
      const adminId = parseInt(this.closest('tr').dataset.adminId);
      console.debug('Assign task clicked for admin ID:', adminId);
      assignTask(adminId);
    });
  });
}

// Fungsi untuk menampilkan data sistem (khusus superadmin)
function displaySystemData() {
  // Tampilkan tugas admin
  const adminTasksTable = document.getElementById('adminTasksTable');
  if (adminTasksTable) {
    adminTasksTable.innerHTML = '';
    
    // Coba ambil data dari API
    fetchData('/api/admin-tasks', 'GET')
      .then(tasks => {
        console.debug('Data tugas admin berhasil dimuat:', tasks);
        // Jika berhasil, gunakan data dari API
        tasks.forEach(task => {
          const row = document.createElement('tr');
          row.dataset.taskId = task.id;
          row.innerHTML = `
            <td>${task.admin}</td>
            <td>${task.area}</td>
            <td>
              <button class="btn btn-sm btn-outline-primary me-1 edit-task-btn"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-sm btn-outline-danger delete-task-btn"><i class="bi bi-trash"></i></button>
            </td>
          `;
          adminTasksTable.appendChild(row);
        });
        
        // Tambahkan event listener untuk tombol aksi
        addTaskActionListeners();
      })
      .catch(error => {
        console.error('Error loading admin tasks:', error);
        // Fallback ke data mock jika API gagal
        const adminTasks = [
          { id: 1, admin: 'Administrator', area: 'Jakarta Selatan', description: 'Mengelola pengambilan sampah' },
          { id: 2, admin: 'Administrator', area: 'Jakarta Timur', description: 'Mengelola laporan pengguna' }
        ];
        
        adminTasks.forEach(task => {
          const row = document.createElement('tr');
          row.dataset.taskId = task.id;
          row.innerHTML = `
            <td>${task.admin}</td>
            <td>${task.area}</td>
            <td>
              <button class="btn btn-sm btn-outline-primary me-1 edit-task-btn"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-sm btn-outline-danger delete-task-btn"><i class="bi bi-trash"></i></button>
            </td>
          `;
          adminTasksTable.appendChild(row);
        });
        
        // Tambahkan event listener untuk tombol aksi
        addTaskActionListeners();
      });
  }
  
  // Tampilkan log sistem
  const systemLogsTable = document.getElementById('systemLogsTable');
  if (systemLogsTable) {
    systemLogsTable.innerHTML = '';
    
    // Coba ambil data dari API
    fetchData('/api/system-logs', 'GET')
      .then(logs => {
        console.debug('Data log sistem berhasil dimuat:', logs);
        // Jika berhasil, gunakan data dari API
        logs.forEach(log => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td>${log.datetime}</td>
            <td>${log.user}</td>
            <td>${log.activity}</td>
            <td>${log.detail}</td>
          `;
          systemLogsTable.appendChild(row);
        });
      })
      .catch(error => {
        console.error('Error loading system logs:', error);
        // Fallback ke data mock jika API gagal
        const systemLogs = [
          { datetime: '2025-05-14 15:30', user: 'Super Administrator', activity: 'Login', detail: 'Login berhasil' },
          { datetime: '2025-05-14 14:45', user: 'Administrator', activity: 'Tambah Jadwal', detail: 'Jadwal baru untuk Jakarta Timur' },
          { datetime: '2025-05-14 13:20', user: 'Super Administrator', activity: 'Tambah Admin', detail: 'Admin baru ditambahkan' }
        ];
        
        systemLogs.forEach(log => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td>${log.datetime}</td>
            <td>${log.user}</td>
            <td>${log.activity}</td>
            <td>${log.detail}</td>
          `;
          systemLogsTable.appendChild(row);
        });
      });
  }
}

// Fungsi untuk menambahkan event listener ke tombol aksi tugas admin
function addTaskActionListeners() {
  // Event listener untuk tombol edit tugas
  document.querySelectorAll('.edit-task-btn').forEach(button => {
    button.addEventListener('click', function() {
      const taskId = this.closest('tr').dataset.taskId;
      console.debug('Edit task clicked for ID:', taskId);
      
      // Implementasi edit tugas
      fetchData(`/api/admin-tasks/${taskId}`, 'GET')
        .then(task => {
          // Isi form edit dengan data tugas
          document.getElementById('editTaskId').value = task.id;
          document.getElementById('editTaskAdmin').value = task.adminId;
          document.getElementById('editTaskArea').value = task.area;
          document.getElementById('editTaskDescription').value = task.description;
          
          // Tampilkan modal edit
          const editTaskModal = new bootstrap.Modal(document.getElementById('editTaskModal'));
          editTaskModal.show();
        })
        .catch(error => {
          console.error('Error fetching task details:', error);
          alert('Gagal mengambil data tugas. Silakan coba lagi.');
        });
    });
  });
  
  // Event listener untuk tombol delete tugas
  document.querySelectorAll('.delete-task-btn').forEach(button => {
    button.addEventListener('click', function() {
      const taskId = this.closest('tr').dataset.taskId;
      console.debug('Delete task clicked for ID:', taskId);
      
      if (confirm('Apakah Anda yakin ingin menghapus tugas ini?')) {
        fetchData(`/api/admin-tasks/${taskId}`, 'DELETE')
          .then(response => {
            console.debug('Task deleted successfully:', response);
            alert('Tugas berhasil dihapus!');
            // Refresh data
            displaySystemData();
          })
          .catch(error => {
            console.error('Error deleting task:', error);
            alert('Gagal menghapus tugas. Silakan coba lagi.');
          });
      }
    });
  });
}

// Navigasi sidebar
function showSection(sectionId) {
  document.querySelectorAll('.section-content').forEach(section => {
    section.style.display = 'none';
  });
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
  });

  document.getElementById(sectionId + 'Section').style.display = 'block';
  document.getElementById(sectionId + 'Link').classList.add('active');

  // Perbarui data sesuai section yang aktif
  switch(sectionId) {
    case 'dashboard':
      displayDashboardData();
      break;
    case 'users':
      displayUsersData();
      break;
    case 'schedule':
      displayScheduleData();
      break;
    case 'reports':
      displayReportsData();
      break;
    case 'admins':
      displayAdminsData();
      break;
    case 'system':
      displaySystemData();
      break;
    case 'members':
      displayMembersData();
      break;
    case 'securityLogs':
      loadSecurityLogs();
      break;
    case 'threats':
      loadThreats();
      break;
    case 'userSecurity':
      loadUserSecurity();
      break;
    case 'vulnScan':
      runVulnScan();
      break;
  }
}

// Ambil data user dari localStorage
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user'));
let currentUserRole = currentUser ? currentUser.role : null;
let currentUserName = currentUser ? currentUser.name : null;

// Validasi login - redirect ke halaman login jika tidak ada token atau user tidak valid
function validateLogin() {
  if (!token || !currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) {
    // Redirect ke halaman login jika user tidak valid
    window.location.href = 'index.html#login';
    return false;
  }
  return true;
}

function setupUserInterface() {
  // Set nama dan role user
  document.getElementById('adminName').textContent = currentUserName;
  document.getElementById('roleDisplay').textContent = currentUserRole === 'superadmin' ? 'Super Administrator' : 'Administrator';
  
  if (currentUserRole === 'superadmin') {
    document.getElementById('roleDisplay').classList.remove('admin-badge');
    document.getElementById('roleDisplay').classList.add('super-admin-badge');
    
    // Tampilkan menu khusus super admin
    document.querySelectorAll('.super-admin-only').forEach(el => {
      el.style.display = '';
    });
  } else {
    // Sembunyikan menu khusus super admin
    document.querySelectorAll('.super-admin-only').forEach(el => {
      el.style.display = 'none';
    });
  }
}

// Fungsi untuk mengganti role (untuk demo)
function switchRole() {
  currentUserRole = currentUserRole === 'admin' ? 'superadmin' : 'admin';
  currentUserName = currentUserRole === 'admin' ? 'Administrator' : 'Super Administrator';
  setupUserInterface();
  showSection('dashboard');
}

// ============================================================
// FITUR KELOLA ANGGOTA (local mock data)
// ============================================================
let members = [
  { id: 1, name: 'Kelompok RT 01', location: 'Jakarta Selatan', coordinator: 'Budi Santoso', members: 15 },
  { id: 2, name: 'Komunitas Peduli Lingkungan', location: 'Jakarta Timur', coordinator: 'Ani Wijaya', members: 23 },
  { id: 3, name: 'Karang Taruna RW 03', location: 'Jakarta Barat', coordinator: 'Dedi Kurniawan', members: 18 }
];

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

function showAddMemberModal() {
  const addMemberModal = new bootstrap.Modal(document.getElementById('addMemberModal'));
  addMemberModal.show();
}

function addMember() {
  const name = document.getElementById('memberName').value;
  const location = document.getElementById('memberLocation').value;
  const coordinator = document.getElementById('memberCoordinator').value;
  const memberCount = document.getElementById('memberCount').value;

  if (!name || !location || !coordinator || !memberCount) {
    alert('Semua field harus diisi');
    return;
  }

  const newMember = {
    id: members.length + 1,
    name,
    location,
    coordinator,
    members: parseInt(memberCount)
  };

  members.push(newMember);
  displayMembersData();
  document.getElementById('addMemberForm').reset();
  const modal = bootstrap.Modal.getInstance(document.getElementById('addMemberModal'));
  modal.hide();
  alert('Anggota berhasil ditambahkan');
}

function editMember(memberId) {
  const member = members.find(m => m.id === memberId);
  if (!member) {
    alert('Anggota tidak ditemukan');
    return;
  }

  document.getElementById('editMemberId').value = member.id;
  document.getElementById('editMemberName').value = member.name;
  document.getElementById('editMemberLocation').value = member.location;
  document.getElementById('editMemberCoordinator').value = member.coordinator;
  document.getElementById('editMemberCount').value = member.members;

  const editModal = new bootstrap.Modal(document.getElementById('editMemberModal'));
  editModal.show();
}

function updateMember() {
  const memberId = parseInt(document.getElementById('editMemberId').value);
  const name = document.getElementById('editMemberName').value;
  const location = document.getElementById('editMemberLocation').value;
  const coordinator = document.getElementById('editMemberCoordinator').value;
  const memberCount = document.getElementById('editMemberCount').value;

  if (!name || !location || !coordinator || !memberCount) {
    alert('Semua field harus diisi');
    return;
  }

  const memberIndex = members.findIndex(m => m.id === memberId);
  if (memberIndex !== -1) {
    members[memberIndex] = {
      ...members[memberIndex],
      name,
      location,
      coordinator,
      members: parseInt(memberCount)
    };
    displayMembersData();
    const modal = bootstrap.Modal.getInstance(document.getElementById('editMemberModal'));
    modal.hide();
    alert('Anggota berhasil diupdate');
  } else {
    alert('Anggota tidak ditemukan');
  }
}

function deleteMember(memberId) {
  if (!confirm('Apakah Anda yakin ingin menghapus anggota ini?')) return;

  const memberIndex = members.findIndex(m => m.id === memberId);
  if (memberIndex !== -1) {
    members.splice(memberIndex, 1);
    displayMembersData();
    alert('Anggota berhasil dihapus');
  } else {
    alert('Anggota tidak ditemukan');
  }
}

// ============================================================
// Fungsi assignTask — Buka modal tetapkan tugas untuk admin
// ============================================================
function assignTask(adminId) {
  fetchData('/api/users', 'GET')
    .then(users => {
      const taskAdmin = document.getElementById('taskAdmin');
      if (taskAdmin) {
        taskAdmin.innerHTML = users
          .filter(u => u.role === 'admin' || u.role === 'superadmin')
          .map(u =>
            `<option value="${u.id}" ${u.id === adminId ? 'selected' : ''}>${u.name}</option>`
          ).join('');
      }
      const assignTaskModal = new bootstrap.Modal(document.getElementById('assignTaskModal'));
      assignTaskModal.show();
    })
    .catch(error => {
      console.error('Error loading users for assign task:', error);
      alert('Gagal memuat data admin. Silakan coba lagi.');
    });
}

