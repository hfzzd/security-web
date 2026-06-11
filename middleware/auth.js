const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { securityLogger } = require('../utils/logger');

// In-memory token blacklist (di production: gunakan Redis)
const tokenBlacklist = new Set();

/**
 * Tambahkan token ke blacklist saat logout
 */
const blacklistToken = (token) => {
  tokenBlacklist.add(token);
  // Bersihkan token yang sudah expired setiap 1 jam
  setTimeout(() => tokenBlacklist.delete(token), 60 * 60 * 1000);
};

/**
 * Middleware autentikasi JWT — Zero Trust: always verify
 */
exports.protect = async (req, res, next) => {
  let token;
  const ip = req.ip || req.socket.remoteAddress;

  // Ambil token dari Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  // Atau dari cookie (lebih aman dari XSS)
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    securityLogger.invalidToken(ip, req.path);
    return res.status(401).json({
      message: 'Akses ditolak. Silakan login terlebih dahulu.',
      code: 'NO_TOKEN'
    });
  }

  // Cek apakah token sudah di-blacklist (logout)
  if (tokenBlacklist.has(token)) {
    securityLogger.invalidToken(ip, req.path);
    return res.status(401).json({
      message: 'Token sudah tidak valid. Silakan login kembali.',
      code: 'TOKEN_BLACKLISTED'
    });
  }

  try {
    // Verifikasi token dengan algoritma eksplisit (HS256)
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    // Zero Trust: selalu cek user di database (bukan hanya percaya token)
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password', 'twoFactorSecret', 'refreshToken'] }
    });

    if (!user) {
      securityLogger.invalidToken(ip, req.path);
      return res.status(401).json({
        message: 'User tidak ditemukan.',
        code: 'USER_NOT_FOUND'
      });
    }

    // Cek apakah akun dikunci
    if (user.lockUntil && user.lockUntil > new Date()) {
      return res.status(423).json({
        message: 'Akun Anda sementara dikunci karena percobaan login berulang.',
        code: 'ACCOUNT_LOCKED'
      });
    }

    req.user = user;
    req.token = token; // Simpan token untuk logout
    next();
  } catch (err) {
    securityLogger.invalidToken(ip, req.path);
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Token sudah kadaluarsa. Silakan login kembali.',
        code: 'TOKEN_EXPIRED'
      });
    }
    return res.status(401).json({
      message: 'Token tidak valid.',
      code: 'INVALID_TOKEN'
    });
  }
};

/**
 * Middleware otorisasi berdasarkan role
 */
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      securityLogger.accessDenied(
        req.user ? req.user.id : 'unknown',
        req.path,
        req.ip,
        req.user ? req.user.role : 'none'
      );
      return res.status(403).json({
        message: 'Anda tidak memiliki izin untuk mengakses resource ini.',
        code: 'FORBIDDEN'
      });
    }
    next();
  };
};

/**
 * Middleware verifikasi refresh token
 */
exports.verifyRefreshToken = async (req, res, next) => {
  const refreshToken = req.body.refreshToken || req.cookies?.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ message: 'Refresh token tidak ditemukan.', code: 'NO_REFRESH_TOKEN' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, {
      algorithms: ['HS256']
    });

    const user = await User.findByPk(decoded.id);
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ message: 'Refresh token tidak valid.', code: 'INVALID_REFRESH_TOKEN' });
    }

    req.user = user;
    req.refreshToken = refreshToken;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Refresh token kadaluarsa.', code: 'REFRESH_TOKEN_EXPIRED' });
  }
};

exports.blacklistToken = blacklistToken;
exports.tokenBlacklist = tokenBlacklist;