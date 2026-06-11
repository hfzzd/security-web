const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const crypto = require('crypto');
const User = require('../models/User');
const SecurityLog = require('../models/SecurityLog');
const PasswordResetToken = require('../models/PasswordResetToken');
const { check, validationResult } = require('express-validator');
const { blacklistToken } = require('../middleware/auth');
const { securityLogger } = require('../utils/logger');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiter');
const { issueCSRFToken } = require('../middleware/csrf');
const { sendPasswordResetEmail, sendPasswordChangedEmail } = require('../utils/mailer');

const router = express.Router();

// Konstanta keamanan
const MAX_LOGIN_ATTEMPTS = parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 5;
const LOCK_DURATION_MS = (parseInt(process.env.LOCK_DURATION_MINUTES) || 15) * 60 * 1000;
const SALT_ROUNDS = 12;

/**
 * Generate access token (short-lived)
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m', algorithm: 'HS256' }
  );
};

/**
 * Generate refresh token (long-lived)
 */
const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d', algorithm: 'HS256' }
  );
};

/**
 * Log security event ke database
 */
const logSecurityEvent = async (event, action, req, details = {}, userId = null, severity = 'info') => {
  try {
    await SecurityLog.create({
      event,
      action,
      userId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      path: req.path,
      method: req.method,
      statusCode: null,
      details: JSON.stringify(details),
      severity
    });
  } catch (err) {
    // Silent fail, jangan sampai gagal log merusak aplikasi
  }
};

// ============================================================
// POST /api/auth/register
// ============================================================
router.post('/register', registerLimiter, [
  check('name', 'Nama harus diisi').notEmpty().trim().isLength({ min: 2, max: 100 }),
  check('email', 'Email tidak valid').isEmail().normalizeEmail(),
  check('password', 'Password harus minimal 8 karakter').isLength({ min: 8 }),
  check('password', 'Password harus mengandung huruf besar').matches(/[A-Z]/),
  check('password', 'Password harus mengandung huruf kecil').matches(/[a-z]/),
  check('password', 'Password harus mengandung angka').matches(/\d/),
  check('password', 'Password harus mengandung karakter khusus').matches(/[@$!%*?&#^()_+\-=\[\]{};':"\\|,.<>\/?]/),
  check('location', 'Lokasi harus diisi').notEmpty().trim().isLength({ max: 255 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, password, location } = req.body;

  try {
    // Cek email sudah terdaftar
    const existing = await User.unscoped().findOne({ where: { email } });
    if (existing) {
      return res.status(400).json({ message: 'Email sudah terdaftar.' });
    }

    // Hash password dengan bcrypt (12 rounds)
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      location,
      role: 'user'
    });

    securityLogger.userRegistered(newUser.id, email, req.ip);
    await logSecurityEvent('AUTH', 'USER_REGISTERED', req, { email }, newUser.id);

    res.status(201).json({ message: 'Akun berhasil dibuat. Silakan login.' });
  } catch (err) {
    securityLogger.serverError(err, req.path, req.ip);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/auth/login
// ============================================================
router.post('/login', loginLimiter, [
  check('email', 'Email tidak valid').isEmail().normalizeEmail(),
  check('password', 'Password harus diisi').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password, totpCode } = req.body;

  try {
    // Cari user dengan password (pakai unscoped karena defaultScope exclude password)
    const user = await User.unscoped().findOne({ where: { email } });

    if (!user) {
      securityLogger.loginFailed(email, req.ip, req.headers['user-agent'], 'USER_NOT_FOUND');
      await logSecurityEvent('AUTH', 'LOGIN_FAILED', req, { email, reason: 'user_not_found' }, null, 'warn');
      // Generic message untuk mencegah user enumeration
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    // Cek akun aktif
    if (!user.isActive) {
      return res.status(403).json({ message: 'Akun Anda telah dinonaktifkan.' });
    }

    // Cek apakah akun dikunci
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remaining = Math.ceil((user.lockUntil - Date.now()) / 1000 / 60);
      securityLogger.loginFailed(email, req.ip, req.headers['user-agent'], 'ACCOUNT_LOCKED');
      return res.status(423).json({
        message: `Akun dikunci karena terlalu banyak percobaan gagal. Coba lagi dalam ${remaining} menit.`,
        code: 'ACCOUNT_LOCKED'
      });
    }

    // Verifikasi password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      // Increment login attempts
      const attempts = (user.loginAttempts || 0) + 1;
      const updateData = { loginAttempts: attempts };

      if (attempts >= MAX_LOGIN_ATTEMPTS) {
        updateData.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        updateData.loginAttempts = 0;
        securityLogger.accountLocked(email, req.ip);
        await logSecurityEvent('AUTH', 'ACCOUNT_LOCKED', req, { email, attempts }, user.id, 'warn');
      }

      await user.update(updateData);
      securityLogger.loginFailed(email, req.ip, req.headers['user-agent'], 'WRONG_PASSWORD');
      await logSecurityEvent('AUTH', 'LOGIN_FAILED', req, { email, attempts, reason: 'wrong_password' }, user.id, 'warn');

      const remaining = MAX_LOGIN_ATTEMPTS - attempts;
      return res.status(401).json({
        message: 'Email atau password salah.',
        attemptsRemaining: remaining > 0 ? remaining : 0
      });
    }

    // Verifikasi 2FA jika aktif
    if (user.twoFactorEnabled) {
      if (!totpCode) {
        return res.status(200).json({
          message: '2FA diperlukan',
          requires2FA: true,
          tempToken: jwt.sign(
            { id: user.id, step: '2fa_required' },
            process.env.JWT_SECRET,
            { expiresIn: '5m', algorithm: 'HS256' }
          )
        });
      }

      // Verifikasi TOTP code
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: String(totpCode),
        window: 1 // Toleransi 30 detik di kedua arah
      });

      if (!verified) {
        securityLogger.twoFAFailed(user.id, req.ip);
        await logSecurityEvent('AUTH', '2FA_FAILED', req, { userId: user.id }, user.id, 'warn');
        return res.status(401).json({ message: 'Kode 2FA tidak valid.' });
      }
    }

    // Login berhasil — reset login attempts
    const refreshToken = generateRefreshToken(user);
    await user.update({
      loginAttempts: 0,
      lockUntil: null,
      lastLogin: new Date(),
      lastLoginIP: req.ip,
      refreshToken
    });

    const accessToken = generateAccessToken(user);

    securityLogger.loginSuccess(user.id, email, req.ip, req.headers['user-agent']);
    await logSecurityEvent('AUTH', 'LOGIN_SUCCESS', req, { email }, user.id);

    // Set refresh token sebagai HttpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 hari
    });

    res.json({
      token: accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        location: user.location,
        twoFactorEnabled: user.twoFactorEnabled,
        lastLogin: user.lastLogin
      }
    });
  } catch (err) {
    securityLogger.serverError(err, req.path, req.ip);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/auth/refresh — Refresh access token
// ============================================================
router.post('/refresh', async (req, res) => {
  const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ message: 'Refresh token tidak ditemukan.', code: 'NO_REFRESH_TOKEN' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
    const user = await User.unscoped().findByPk(decoded.id);

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ message: 'Refresh token tidak valid.', code: 'INVALID_REFRESH_TOKEN' });
    }

    // Generate token baru (token rotation)
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    await user.update({ refreshToken: newRefreshToken });

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({ token: newAccessToken });
  } catch (err) {
    res.status(401).json({ message: 'Refresh token kadaluarsa.', code: 'REFRESH_TOKEN_EXPIRED' });
  }
});

// ============================================================
// POST /api/auth/logout
// ============================================================
router.post('/logout', require('../middleware/auth').protect, async (req, res) => {
  try {
    // Blacklist access token saat ini
    if (req.token) {
      blacklistToken(req.token);
    }

    // Hapus refresh token dari database
    await req.user.update({ refreshToken: null });

    // Clear cookie
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });

    securityLogger.logout(req.user.id, req.ip);
    await logSecurityEvent('AUTH', 'LOGOUT', req, {}, req.user.id);

    res.json({ message: 'Berhasil logout.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/auth/me — Profil user yang sedang login
// ============================================================
router.get('/me', require('../middleware/auth').protect, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan.' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/auth/2fa/setup — Setup 2FA (generate QR code)
// ============================================================
router.post('/2fa/setup', require('../middleware/auth').protect, async (req, res) => {
  try {
    const user = await User.unscoped().findByPk(req.user.id);

    if (user.twoFactorEnabled) {
      return res.status(400).json({ message: '2FA sudah aktif.' });
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `SampahKita (${user.email})`,
      length: 20
    });

    // Simpan secret sementara (belum diaktifkan)
    await User.unscoped().update(
      { twoFactorSecret: secret.base32 },
      { where: { id: user.id } }
    );

    // Generate QR code sebagai data URL (menggunakan speakeasy URL)
    const otpAuthUrl = speakeasy.otpauthURL({
      secret: secret.ascii,
      label: `SampahKita:${user.email}`,
      issuer: 'SampahKita Security'
    });

    // Return URL untuk di-generate QR-nya di frontend
    res.json({
      message: 'Secret 2FA berhasil dibuat. Scan QR code dengan aplikasi authenticator.',
      otpAuthUrl,
      manualEntry: secret.base32
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/auth/2fa/verify — Verifikasi dan aktifkan 2FA
// ============================================================
router.post('/2fa/verify', require('../middleware/auth').protect, [
  check('token', 'Token 2FA harus diisi').notEmpty().isLength({ min: 6, max: 6 }).isNumeric()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const user = await User.unscoped().findByPk(req.user.id);

    if (!user.twoFactorSecret) {
      return res.status(400).json({ message: 'Setup 2FA terlebih dahulu.' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: req.body.token,
      window: 1
    });

    if (!verified) {
      securityLogger.twoFAFailed(user.id, req.ip);
      return res.status(401).json({ message: 'Kode 2FA tidak valid. Pastikan waktu perangkat Anda sinkron.' });
    }

    await User.unscoped().update(
      { twoFactorEnabled: true },
      { where: { id: user.id } }
    );

    securityLogger.twoFAEnabled(user.id, req.ip);
    await logSecurityEvent('AUTH', '2FA_ENABLED', req, {}, user.id);

    res.json({ message: '2FA berhasil diaktifkan.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/auth/2fa/disable — Nonaktifkan 2FA
// ============================================================
router.post('/2fa/disable', require('../middleware/auth').protect, [
  check('password', 'Password harus diisi').notEmpty(),
  check('token', 'Kode 2FA harus diisi').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const user = await User.unscoped().findByPk(req.user.id);

    // Verifikasi password
    const isMatch = await bcrypt.compare(req.body.password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Password salah.' });
    }

    // Verifikasi TOTP
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: req.body.token,
      window: 1
    });

    if (!verified) {
      return res.status(401).json({ message: 'Kode 2FA tidak valid.' });
    }

    await User.unscoped().update(
      { twoFactorEnabled: false, twoFactorSecret: null },
      { where: { id: user.id } }
    );

    await logSecurityEvent('AUTH', '2FA_DISABLED', req, {}, user.id, 'warn');
    res.json({ message: '2FA berhasil dinonaktifkan.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/auth/change-password
// ============================================================
router.post('/change-password', require('../middleware/auth').protect, [
  check('oldPassword', 'Password lama harus diisi').notEmpty(),
  check('newPassword', 'Password baru minimal 8 karakter').isLength({ min: 8 }),
  check('newPassword', 'Password harus mengandung huruf besar').matches(/[A-Z]/),
  check('newPassword', 'Password harus mengandung huruf kecil').matches(/[a-z]/),
  check('newPassword', 'Password harus mengandung angka').matches(/\d/),
  check('newPassword', 'Password harus mengandung karakter khusus').matches(/[@$!%*?&#^()_+\-=\[\]{};':"\\|,.<>\/?]/)
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const user = await User.unscoped().findByPk(req.user.id);
    const isMatch = await bcrypt.compare(req.body.oldPassword, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Password lama tidak benar.' });
    }

    const hashedPassword = await bcrypt.hash(req.body.newPassword, SALT_ROUNDS);
    await user.update({ password: hashedPassword });

    // Blacklist token saat ini (paksa login ulang)
    if (req.token) blacklistToken(req.token);
    await user.update({ refreshToken: null });
    res.clearCookie('refreshToken');

    await logSecurityEvent('AUTH', 'PASSWORD_CHANGED', req, {}, user.id, 'warn');
    res.json({ message: 'Password berhasil diubah. Silakan login kembali.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/auth/csrf-token — Terbitkan CSRF token
// ============================================================
router.get('/csrf-token', issueCSRFToken);

// ============================================================
// POST /api/auth/forgot-password — Request link reset password
// ============================================================
const forgotPasswordLimiter = require('../middleware/rateLimiter').registerLimiter; // Gunakan limiter ketat

router.post('/forgot-password', [
  check('email', 'Email tidak valid').isEmail().normalizeEmail()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email } = req.body;

  // Selalu respons sama untuk mencegah user enumeration
  const genericResponse = { message: 'Jika email terdaftar, link reset password akan dikirim dalam beberapa menit.' };

  try {
    const user = await User.unscoped().findOne({ where: { email } });

    if (!user || !user.isActive) {
      // Delay untuk mencegah timing-based enumeration
      await new Promise(r => setTimeout(r, 1000 + Math.random() * 500));
      return res.json(genericResponse);
    }

    // Hapus token lama yang belum digunakan
    await PasswordResetToken.destroy({ where: { userId: user.id, used: false } });

    // Generate secure random token (32 bytes = 64 hex chars)
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const expiryMinutes = parseInt(process.env.RESET_TOKEN_EXPIRES_MINUTES) || 15;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    await PasswordResetToken.create({
      userId: user.id,
      tokenHash,
      expiresAt,
      ip: req.ip
    });

    // Kirim email dengan raw token
    await sendPasswordResetEmail(email, rawToken, user.name);

    await logSecurityEvent('AUTH', 'PASSWORD_RESET_REQUESTED', req, { email }, user.id);
    securityLogger.loginFailed(email, req.ip, req.headers['user-agent'], 'PASSWORD_RESET_REQUESTED');

    res.json(genericResponse);
  } catch (err) {
    securityLogger.serverError(err, req.path, req.ip);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/auth/reset-password — Reset password dengan token
// ============================================================
router.post('/reset-password', [
  check('token', 'Token reset tidak valid').notEmpty().isLength({ min: 64, max: 64 }).isHexadecimal(),
  check('newPassword', 'Password baru minimal 8 karakter').isLength({ min: 8 }),
  check('newPassword', 'Password harus mengandung huruf besar').matches(/[A-Z]/),
  check('newPassword', 'Password harus mengandung huruf kecil').matches(/[a-z]/),
  check('newPassword', 'Password harus mengandung angka').matches(/\d/),
  check('newPassword', 'Password harus mengandung karakter khusus').matches(/[@$!%*?&#^()_+\-=\[\]{};':"\\|,.<>\/?]/)
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { token, newPassword } = req.body;

  try {
    // Hash token yang diterima untuk dibandingkan dengan database
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const resetRecord = await PasswordResetToken.findOne({
      where: { tokenHash, used: false }
    });

    if (!resetRecord) {
      return res.status(400).json({ message: 'Token reset tidak valid atau sudah digunakan.', code: 'INVALID_RESET_TOKEN' });
    }

    // Cek apakah token sudah kadaluarsa
    if (new Date() > resetRecord.expiresAt) {
      await resetRecord.destroy();
      return res.status(400).json({ message: 'Token reset sudah kadaluarsa. Silakan request reset baru.', code: 'RESET_TOKEN_EXPIRED' });
    }

    const user = await User.unscoped().findByPk(resetRecord.userId);
    if (!user) {
      return res.status(400).json({ message: 'User tidak ditemukan.', code: 'USER_NOT_FOUND' });
    }

    // Pastikan password baru tidak sama dengan password lama
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({ message: 'Password baru tidak boleh sama dengan password lama.' });
    }

    // Hash password baru
    const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

    // Update password & tandai token sebagai sudah digunakan
    await user.update({
      password: hashedPassword,
      loginAttempts: 0,
      lockUntil: null,
      refreshToken: null // Invalidasi semua sesi aktif
    });

    // Tandai token sebagai sudah digunakan (tidak dihapus untuk audit trail)
    await resetRecord.update({ used: true });

    // Kirim email konfirmasi
    await sendPasswordChangedEmail(user.email, user.name);

    await logSecurityEvent('AUTH', 'PASSWORD_RESET_SUCCESS', req, { userId: user.id }, user.id, 'warn');

    res.json({ message: 'Password berhasil direset. Silakan login dengan password baru.' });
  } catch (err) {
    securityLogger.serverError(err, req.path, req.ip);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/auth/reset-password/validate — Validasi token sebelum show form
// ============================================================
router.get('/reset-password/validate', [
  check('token', 'Token tidak valid').notEmpty().isLength({ min: 64, max: 64 }).isHexadecimal()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ valid: false, message: 'Token tidak valid.' });
  }

  try {
    const tokenHash = crypto.createHash('sha256').update(req.query.token).digest('hex');
    const resetRecord = await PasswordResetToken.findOne({ where: { tokenHash, used: false } });

    if (!resetRecord || new Date() > resetRecord.expiresAt) {
      return res.json({ valid: false, message: 'Token tidak valid atau sudah kadaluarsa.' });
    }

    res.json({ valid: true, message: 'Token valid. Silakan masukkan password baru.' });
  } catch (err) {
    res.status(500).json({ valid: false, message: 'Server error.' });
  }
});

module.exports = router;