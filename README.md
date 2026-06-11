# SampahKita v2.0

Aplikasi manajemen sampah berbasis lokasi dengan sistem keamanan berlapis (**Defense-in-Depth**).

## Fitur Aplikasi

- **Manajemen Jadwal** – Pembuangan sampah terjadwal per wilayah
- **Pelaporan** – Laporan masalah sampah dengan upload gambar
- **Autentikasi & Otorisasi** – Register, login, role-based access (user/admin/superadmin)
- **2FA (Two-Factor Authentication)** – Keamanan login berlapis menggunakan TOTP
- **Reset Password** – Lupa password dengan tautan email (expirable token)
- **Admin Dashboard** – Manajemen pengguna, pantau aktivitas, audit trail

## Sistem Keamanan (Defense-in-Depth)

Berlapis dari network layer hingga application layer:

| Lapisan | Teknologi | Keterangan |
|---------|-----------|------------|
| **Network IDS** | Suricata | Aturan deteksi SQLi, XSS, path traversal, scanner |
| **SIEM** | Wazuh | Kumpulkan & korelasi log keamanan, aturan kustom |
| **Reverse Proxy** | Nginx | HTTPS/TLS 1.2/1.3, rate limiting, security headers |
| **Web App Firewall** | WAF Kustom | Deteksi SQLi, XSS, path traversal, command injection |
| **IDS Aplikasi** | IDS Behavioral | Path scanning, request flooding, IP blocking otomatis |
| **AI Detector** | Statistical Anomaly | Deteksi serangan zero-day via entropy & bobot kata kunci |
| **Rate Limiter** | express-rate-limit | Global, login, register, upload, 2FA |
| **CSRF Protection** | Double Submit Cookie | Synchronizer token pattern |
| **Input Sanitasi** | sanitize-html | Bersihkan input dari HTML berbahaya |
| **Encryption** | AES-256-CBC | Enkripsi data sensitif di database (lokasi, 2FA secret) |
| **Helmet** | Security Headers | CSP, HSTS, X-Frame-Options, dll. |
| **Audit Log** | Winston + Telegram | Logging terstruktur + notifikasi real-time |

## Teknologi

- **Backend:** Node.js, Express.js
- **Database:** MySQL 8.0, Sequelize ORM
- **Frontend:** HTML, CSS, JavaScript (vanilla, Bootstrap CDN)
- **Container:** Docker, Docker Compose
- **Reverse Proxy:** Nginx (Alpine)
- **State Management:** Redis (opsional, untuk production)
- **CI/CD:** GitHub Actions (npm audit, Gitleaks, Trivy)

## Struktur Proyek

```
sampahkita/
├── config/            # Konfigurasi database
├── logs/              # Log aplikasi & keamanan
├── middleware/         # Stack keamanan
│   ├── auth.js        # JWT authentication
│   ├── csrf.js        # CSRF double submit cookie
│   ├── ids.js         # Intrusion Detection System
│   ├── aiDetector.js  # AI anomaly detector (statistical)
│   ├── waf.js         # Web Application Firewall
│   ├── rateLimiter.js # Rate limiting
│   ├── sanitize.js    # Input sanitization
│   └── upload.js      # File upload validation
├── models/            # Sequelize models
├── nginx/             # Nginx config + SSL certificates
├── public/            # Frontend (HTML, CSS, JS)
├── routes/            # API routes (auth, users, jadwal, laporan, security)
├── scripts/           # Utilitas (vuln-scanner, add-admin)
├── suricata/          # Suricata IDS rules
├── uploads/           # File uploads
├── utils/             # Encryption, mailer, logger
├── wazuh/             # Wazuh SIEM rules
├── .github/workflows/ # CI/CD security pipeline
├── docker-compose.yml # Orkestrasi container
├── Dockerfile         # Container image
└── server.js          # Entry point aplikasi
```

## Instalasi & Menjalankan

### Prasyarat

- Node.js >= 18
- MySQL 8.0
- npm

### Development (Lokal)

```bash
# Clone repositori
git clone <repo-url>
cd sampahkita

# Install dependensi
npm install

# Salin .env dan sesuaikan konfigurasi database
# .env sudah tersedia; sesuaikan DB_USER, DB_PASSWORD, DB_HOST

# Jalankan dengan nodemon (hot reload)
npm run dev

# Atau production mode
npm start
```

### Production (Docker Compose)

```bash
# Build dan jalankan semua service
docker-compose up -d --build

# Service:
# - sampahkita_db     (MySQL 8.0)
# - sampahkita_web    (Express.js)
# - sampahkita_nginx  (Nginx HTTPS)
# - sampahkita_redis  (Redis untuk state persistence)
```

Akses aplikasi di `http://localhost:80` (dialihkan ke HTTPS).

## API Endpoints

### Autentikasi
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| POST | `/api/auth/register` | Registrasi user baru |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| POST | `/api/auth/refresh` | Refresh JWT token |
| GET | `/api/auth/me` | Profil user saat ini |
| GET | `/api/auth/csrf-token` | Dapatkan CSRF token |
| POST | `/api/auth/forgot-password` | Lupa password |
| POST | `/api/auth/reset-password` | Reset password |
| POST | `/api/auth/2fa/setup` | Setup 2FA |
| POST | `/api/auth/2fa/verify` | Verifikasi 2FA |
| POST | `/api/auth/change-password` | Ganti password |

### Lainnya
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET/POST | `/api/jadwal` | Manajemen jadwal sampah |
| GET/POST | `/api/laporan` | Laporan masalah sampah |
| GET/POST/PUT/DELETE | `/api/users` | Manajemen pengguna (admin) |
| GET | `/api/security/logs` | Log keamanan |
| GET | `/api/security/stats` | Statistik keamanan |
| GET | `/api/security/threats` | Ancaman terdeteksi |
| GET | `/api/security/vuln-scan` | Hasil vulnerability scan |

## Security Dashboard

Akses dashboard keamanan di `/security-dashboard` untuk memantau:
- Statistik real-time serangan (WAF, IDS, rate limit)
- IP yang diblokir
- Log keamanan terbaru
- Vulnerability scan report

## Vulnerability Scanner

```bash
npm run vuln-scan
```

Menjalankan 30+ pemeriksaan keamanan:
- Kekuatan secret/key (JWT, encryption, CSRF)
- Konfigurasi environment
- Keamanan filesystem
- Kelengkapan middleware keamanan
- Infrastruktur (Docker, Nginx, Suricata, Wazuh)
- CI/CD pipeline

## Lisensi

Proyek ini dikembangkan untuk tujuan edukasi keamanan jaringan.
