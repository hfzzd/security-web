const express = require('express');
const dotenv = require('dotenv');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const fs = require('fs');

dotenv.config();

const sequelize = require('./config/db');
const authRoutes = require('./routes/auth');
const jadwalRoutes = require('./routes/jadwal');
const laporanRoutes = require('./routes/laporan');
const usersRoutes = require('./routes/users');
const securityRoutes = require('./routes/security');
const adminRoutes = require('./routes/admin');

const { globalLimiter } = require('./middleware/rateLimiter');
const { wafMiddleware } = require('./middleware/waf');
const { idsMiddleware } = require('./middleware/ids');
const { sanitizeInput } = require('./middleware/sanitize');
const { aiDetectorMiddleware } = require('./middleware/aiDetector');
const { csrfProtection } = require('./middleware/csrf');
const { logger, securityLogger } = require('./utils/logger');

// Import models agar sync berjalan dengan benar
require('./models/User');
require('./models/Jadwal');
require('./models/Laporan');
require('./models/SecurityLog');
require('./models/PasswordResetToken');
require('./models/AdminTask');

const app = express();

// ============================================================
// TRUST PROXY (jika di balik Nginx/reverse proxy)
// ============================================================
app.set('trust proxy', 1);

// ============================================================
// SECURITY HEADERS — Helmet dengan CSP yang aman
// ============================================================
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      // Izinkan inline scripts untuk dashboard pages
      scriptSrc: [
        "'self'",
        "'unsafe-inline'",
        "https://cdn.jsdelivr.net",
        "https://cdnjs.cloudflare.com"
      ],
      styleSrc: [
        "'self'",
        "https://cdn.jsdelivr.net",
        "https://cdnjs.cloudflare.com",
        "https://fonts.googleapis.com",
        // Izinkan style inline terbatas untuk Bootstrap
        "'unsafe-inline'"
      ],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net"],
      imgSrc: [
        "'self'",
        "data:",
        "blob:",
        "https://img.freepik.com",
        "https://via.placeholder.com"
      ],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
    }
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  frameguard: { action: 'deny' }
}));

// ============================================================
// CORS
// ============================================================
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:8080',
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'http://127.0.0.1:8080'
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
}));

// ============================================================
// BODY PARSER & COOKIE PARSER
// ============================================================
app.use(express.json({ limit: '10kb' })); // Batasi body size
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ============================================================
// HTTP ACCESS LOGGING (Morgan → Winston)
// ============================================================
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const accessLogStream = fs.createWriteStream(
  path.join(logsDir, 'access.log'),
  { flags: 'a' }
);

app.use(morgan('combined', { stream: accessLogStream }));
app.use(morgan('dev')); // Console output saat development

// ============================================================
// SECURITY MIDDLEWARE STACK
// ============================================================

// 1. IDS/IPS — Deteksi anomali berdasarkan IP behavior
app.use(idsMiddleware);

// 2. AI Anomaly Detector — Deteksi muatan berbahaya berdasarkan statistik/entropy
app.use(aiDetectorMiddleware);

// 3. WAF — Deteksi payload berbahaya
app.use(wafMiddleware);

// 4. Global rate limiter
app.use(globalLimiter);

// 5. Input sanitization
app.use(sanitizeInput);

// 6. CSRF Protection — Double Submit Cookie (aktif pada POST/PUT/PATCH/DELETE)
app.use(csrfProtection);

// ============================================================
// STATIC FILES — Serve frontend
// ============================================================
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
  etag: true
}));

// Serve uploaded files dengan header keamanan
app.use('/uploads', (req, res, next) => {
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
}, express.static(uploadsDir));

// ============================================================
// API ROUTES
// ============================================================
app.use('/api/auth', authRoutes);
app.use('/api/jadwal', jadwalRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/security', securityRoutes);
app.use('/api', adminRoutes);

// ============================================================
// HEALTH CHECK
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// ============================================================
// API DOCUMENTATION
// ============================================================
app.get('/api', (req, res) => {
  res.json({
    name: 'SampahKita API',
    version: '2.0.0',
    security: 'hardened',
    endpoints: {
      auth: [
        'POST /api/auth/register',
        'POST /api/auth/login',
        'POST /api/auth/logout',
        'POST /api/auth/refresh',
        'GET  /api/auth/me',
        'GET  /api/auth/csrf-token',
        'POST /api/auth/forgot-password',
        'POST /api/auth/reset-password',
        'GET  /api/auth/reset-password/validate',
        'POST /api/auth/2fa/setup',
        'POST /api/auth/2fa/verify',
        'POST /api/auth/2fa/disable',
        'POST /api/auth/change-password'
      ],
      jadwal: ['GET /api/jadwal', 'GET /api/jadwal/user', 'POST /api/jadwal', 'PATCH /api/jadwal/:id', 'DELETE /api/jadwal/:id'],
      laporan: ['GET /api/laporan', 'GET /api/laporan/user', 'POST /api/laporan', 'PUT /api/laporan/:id', 'DELETE /api/laporan/:id'],
      users: ['GET /api/users', 'POST /api/users', 'PUT /api/users/:id', 'DELETE /api/users/:id'],
      security: ['GET /api/security/logs', 'GET /api/security/stats', 'GET /api/security/threats', 'GET /api/security/vuln-scan']
    }
  });
});

// ============================================================
// FRONTEND ROUTES (SPA)
// ============================================================
app.get('/admin-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
});

app.get('/security-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'security-dashboard.html'));
});

app.get('/reset-password', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'reset-password.html'));
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Catch-all untuk frontend SPA
app.get('*', (req, res) => {
  // Jangan redirect API calls
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================================
// GLOBAL ERROR HANDLER
// ============================================================
app.use((err, req, res, next) => {
  // CORS error
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ message: 'Origin tidak diizinkan.' });
  }

  securityLogger.serverError(err, req.path, req.ip);
  logger.error('Unhandled error', { error: err.message, stack: err.stack, path: req.path });

  // Jangan expose stack trace di production
  const message = process.env.NODE_ENV === 'production' ? 'Internal server error.' : err.message;
  res.status(err.status || 500).json({ message });
});

// ============================================================
// DATABASE SYNC & SERVER START
// ============================================================
const PORT = process.env.PORT || 5000;

sequelize.sync({ alter: false })
  .then(() => {
    logger.info('MySQL database connected and synced');
    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`🚀 SampahKita Server running on port ${PORT}`);
      logger.info(`📊 Security Dashboard: http://localhost:${PORT}/security-dashboard`);
      logger.info(`🌍 Frontend: http://localhost:${PORT}`);
      logger.info(`🔒 Security: WAF + IDS + Rate Limiter + 2FA aktif`);
    });
  })
  .catch(err => {
    console.error('CRITICAL: Database connection failed:', err);
    logger.error('Database connection failed', { error: err.message });
    setTimeout(() => process.exit(1), 1000); // Allow time for logs to flush
  });

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('uncaughtException', (err) => {
  console.error('CRITICAL: Uncaught Exception:', err);
  logger.error('Uncaught Exception', { error: err.message, stack: err.stack });
  setTimeout(() => process.exit(1), 1000);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection', { reason: String(reason) });
});

module.exports = app;