const rateLimit = require('express-rate-limit');
const { securityLogger } = require('../utils/logger');

// Handler saat rate limit tercapai
const rateLimitHandler = (req, res, next, options) => {
  securityLogger.rateLimitExceeded(req.ip, req.path);
  res.status(options.statusCode).json({
    message: options.message,
    retryAfter: Math.ceil(options.windowMs / 1000 / 60) + ' menit'
  });
};

// Rate limiter global (semua endpoint)
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Terlalu banyak permintaan dari IP ini. Coba lagi nanti.',
  handler: rateLimitHandler
});

// Rate limiter ketat untuk login (mencegah brute force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: parseInt(process.env.LOGIN_RATE_LIMIT_MAX) || 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Terlalu banyak percobaan login. Silakan coba lagi dalam 15 menit.',
  skipSuccessfulRequests: true, // Hanya hitung request yang gagal
  handler: rateLimitHandler
});

// Rate limiter untuk registrasi
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 jam
  max: parseInt(process.env.REGISTER_RATE_LIMIT_MAX) || 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Terlalu banyak registrasi dari IP ini. Silakan coba lagi dalam 1 jam.',
  handler: rateLimitHandler
});

// Rate limiter untuk API upload
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 jam
  max: 20,
  message: 'Terlalu banyak upload dalam 1 jam.',
  handler: rateLimitHandler
});

// Rate limiter untuk 2FA
const twoFALimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Terlalu banyak percobaan verifikasi 2FA.',
  handler: rateLimitHandler
});

// Rate limiter untuk security dashboard
const securityApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Terlalu banyak request ke security API.',
  handler: rateLimitHandler
});

module.exports = {
  globalLimiter,
  loginLimiter,
  registerLimiter,
  uploadLimiter,
  twoFALimiter,
  securityApiLimiter
};
