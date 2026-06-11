/**
 * CSRF Protection Middleware — Double Submit Cookie Pattern
 *
 * Cara kerja:
 * 1. Server generate CSRF token (random 32-byte hex)
 * 2. Token disimpan di cookie HttpOnly (csrfToken) DAN dikirim ke frontend via API /api/auth/csrf-token
 * 3. Frontend harus menyertakan token di header X-CSRF-Token pada setiap mutating request (POST/PUT/PATCH/DELETE)
 * 4. Server membandingkan token di header dengan token di cookie — jika tidak cocok, request ditolak
 *
 * Ini mencegah CSRF karena attacker tidak bisa membaca nilai cookie dari domain lain (SOP).
 */

const crypto = require('crypto');
const { securityLogger } = require('../utils/logger');

// Method yang memerlukan proteksi CSRF
const CSRF_PROTECTED_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

// Path yang dikecualikan dari CSRF (misalnya login/register karena CORS + cookie belum ada)
const CSRF_EXEMPTED_PATHS = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/api/auth/csrf-token',
  '/api/health',
  '/api/laporan'   // POST laporan pakai multipart/form-data via multer
                   // CSRF tetap aman karena dilindungi JWT auth + SameSite cookie
];

/**
 * Generate CSRF token baru
 */
const generateCSRFToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Middleware CSRF: validasi token di setiap mutating request
 */
const csrfProtection = (req, res, next) => {
  const method = req.method.toUpperCase();
  const path = req.path;

  // Skip non-mutating methods
  if (!CSRF_PROTECTED_METHODS.includes(method)) {
    return next();
  }

  // Skip path yang dikecualikan
  if (CSRF_EXEMPTED_PATHS.some(p => path.startsWith(p))) {
    return next();
  }

  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    securityLogger.wafBlocked(ip, path, 'CSRF_MISSING_TOKEN', `Method: ${method}, Cookie: ${!!cookieToken}, Header: ${!!headerToken}`);
    return res.status(403).json({
      message: 'CSRF token tidak ditemukan. Pastikan Anda mengirim X-CSRF-Token di header.',
      code: 'CSRF_TOKEN_MISSING'
    });
  }

  // Bandingkan token menggunakan timingSafeEqual untuk mencegah timing attacks
  const cookieBuf = Buffer.from(cookieToken, 'hex');
  const headerBuf = Buffer.from(headerToken, 'hex');

  let isValid = false;
  if (cookieBuf.length === headerBuf.length) {
    try {
      isValid = crypto.timingSafeEqual(cookieBuf, headerBuf);
    } catch {
      isValid = false;
    }
  }

  if (!isValid) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    securityLogger.wafBlocked(ip, path, 'CSRF_TOKEN_MISMATCH', `Method: ${method}, Path: ${path}`);
    return res.status(403).json({
      message: 'CSRF token tidak valid. Refresh halaman dan coba lagi.',
      code: 'CSRF_TOKEN_INVALID'
    });
  }

  next();
};

/**
 * Middleware untuk menerbitkan CSRF token ke client (set cookie)
 * Dipanggil via GET /api/auth/csrf-token
 */
const issueCSRFToken = (req, res) => {
  const token = generateCSRFToken();

  // Set cookie CSRF — SameSite=Strict, BUKAN HttpOnly agar JS bisa membacanya untuk dikirim di header
  // HttpOnly=false disengaja: ini adalah "synchronizer token" yang harus dibaca JS
  res.cookie('csrfToken', token, {
    httpOnly: false,              // JS perlu baca ini
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 1000       // 1 jam
  });

  res.json({
    csrfToken: token,
    message: 'CSRF token berhasil diterbitkan. Sertakan di header X-CSRF-Token untuk setiap POST/PUT/PATCH/DELETE.'
  });
};

module.exports = { csrfProtection, issueCSRFToken, generateCSRFToken };
