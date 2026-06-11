const winston = require('winston');
const path = require('path');
const fs = require('fs');
const axios = require('axios');

// Buat folder logs jika belum ada
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Format log
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] ${level}: ${message}${metaStr}`;
  })
);

// Logger utama
const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: logFormat,
  transports: [
    // Log semua ke combined.log
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 5,
      tailable: true
    }),
    // Log error ke error.log
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 10485760,
      maxFiles: 5,
      tailable: true
    }),
    // Log keamanan ke security.log
    new winston.transports.File({
      filename: path.join(logsDir, 'security.log'),
      maxsize: 10485760,
      maxFiles: 10,
      tailable: true
    }),
  ]
});

// Tambahkan console transport di development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({ format: consoleFormat }));
}

// Fungsi kirim notifikasi Telegram
const sendTelegramAlert = async (message) => {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId || botToken === 'your_telegram_bot_token_here') {
    logger.debug('Telegram not configured, skipping notification');
    return;
  }

  try {
    await axios.post(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      chat_id: chatId,
      text: `🔐 *SampahKita Security Alert*\n\n${message}`,
      parse_mode: 'Markdown'
    }, { timeout: 5000 });
  } catch (err) {
    logger.error('Failed to send Telegram notification', { error: err.message });
  }
};

// Security event logger dengan Telegram notification
const securityLogger = {
  // Login berhasil
  loginSuccess: (userId, email, ip, userAgent) => {
    logger.info('LOGIN_SUCCESS', { userId, email, ip, userAgent, event: 'AUTH' });
  },

  // Login gagal
  loginFailed: (email, ip, userAgent, reason) => {
    const msg = `⚠️ Login Failed\nEmail: ${email}\nIP: ${ip}\nReason: ${reason}`;
    logger.warn('LOGIN_FAILED', { email, ip, userAgent, reason, event: 'AUTH' });
    sendTelegramAlert(msg);
  },

  // Akun dikunci
  accountLocked: (email, ip) => {
    const msg = `🚨 Account Locked!\nEmail: ${email}\nIP: ${ip}\nReason: Too many failed login attempts`;
    logger.warn('ACCOUNT_LOCKED', { email, ip, event: 'AUTH' });
    sendTelegramAlert(msg);
  },

  // Akses ditolak (403)
  accessDenied: (userId, path, ip, role) => {
    logger.warn('ACCESS_DENIED', { userId, path, ip, role, event: 'AUTHZ' });
  },

  // Token tidak valid
  invalidToken: (ip, path) => {
    logger.warn('INVALID_TOKEN', { ip, path, event: 'AUTH' });
  },

  // WAF mendeteksi serangan
  wafBlocked: (ip, path, attackType, payload) => {
    const msg = `🛡️ WAF Blocked Attack!\nType: ${attackType}\nIP: ${ip}\nPath: ${path}\nPayload: ${payload.substring(0, 100)}`;
    logger.warn('WAF_BLOCKED', { ip, path, attackType, payload: payload.substring(0, 200), event: 'WAF' });
    sendTelegramAlert(msg);
  },

  // Rate limit terlampaui
  rateLimitExceeded: (ip, path) => {
    const msg = `⚡ Rate Limit Exceeded!\nIP: ${ip}\nPath: ${path}`;
    logger.warn('RATE_LIMIT_EXCEEDED', { ip, path, event: 'RATELIMIT' });
    sendTelegramAlert(msg);
  },

  // File upload mencurigakan
  suspiciousUpload: (userId, filename, mimetype, ip) => {
    const msg = `📎 Suspicious File Upload!\nUser: ${userId}\nFile: ${filename}\nType: ${mimetype}\nIP: ${ip}`;
    logger.warn('SUSPICIOUS_UPLOAD', { userId, filename, mimetype, ip, event: 'UPLOAD' });
    sendTelegramAlert(msg);
  },

  // IDS mendeteksi anomali
  idsAlert: (ip, type, details) => {
    const msg = `🔍 IDS Alert!\nType: ${type}\nIP: ${ip}\nDetails: ${details}`;
    logger.warn('IDS_ALERT', { ip, type, details, event: 'IDS' });
    sendTelegramAlert(msg);
  },

  // Registrasi user baru
  userRegistered: (userId, email, ip) => {
    logger.info('USER_REGISTERED', { userId, email, ip, event: 'AUTH' });
  },

  // Logout
  logout: (userId, ip) => {
    logger.info('LOGOUT', { userId, ip, event: 'AUTH' });
  },

  // 2FA event
  twoFAEnabled: (userId, ip) => {
    logger.info('2FA_ENABLED', { userId, ip, event: 'AUTH' });
  },

  twoFAFailed: (userId, ip) => {
    const msg = `🔐 2FA Verification Failed!\nUser: ${userId}\nIP: ${ip}`;
    logger.warn('2FA_FAILED', { userId, ip, event: 'AUTH' });
    sendTelegramAlert(msg);
  },

  // Role berubah
  roleChanged: (adminId, targetUserId, oldRole, newRole, ip) => {
    const msg = `👤 Role Changed!\nAdmin: ${adminId}\nTarget: ${targetUserId}\n${oldRole} → ${newRole}\nIP: ${ip}`;
    logger.info('ROLE_CHANGED', { adminId, targetUserId, oldRole, newRole, ip, event: 'ADMIN' });
    sendTelegramAlert(msg);
  },

  // Error server
  serverError: (error, path, ip) => {
    logger.error('SERVER_ERROR', { error: error.message, stack: error.stack, path, ip, event: 'SYSTEM' });
  }
};

module.exports = { logger, securityLogger, sendTelegramAlert };
