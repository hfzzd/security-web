const { securityLogger } = require('../utils/logger');

// In-memory store untuk tracking IP (di production: gunakan Redis)
const ipTracker = new Map();

// Konfigurasi IDS
const IDS_CONFIG = {
  // Threshold untuk deteksi port scanning / path scanning
  MAX_UNIQUE_PATHS: 30,     // Maksimum path unik dalam window
  PATH_WINDOW_MS: 60 * 1000, // 1 menit

  // Threshold untuk deteksi anomaly request rate
  ANOMALY_THRESHOLD: 50,    // Request per window sebelum alert
  ANOMALY_WINDOW_MS: 30 * 1000, // 30 detik

  // Durasi block otomatis
  BLOCK_DURATION_MS: 30 * 60 * 1000, // 30 menit

  // IP yang selalu diizinkan (whitelist)
  WHITELIST: ['127.0.0.1', '::1', '::ffff:127.0.0.1'],

  // Path yang dicurigai sebagai scanning
  SUSPICIOUS_PATHS: [
    '/admin', '/wp-admin', '/wp-login', '/.env', '/config',
    '/phpmyadmin', '/.git', '/backup', '/sql', '/xmlrpc',
    '/shell', '/webshell', '/cmd', '/console', '/actuator',
    '/api-docs', '/swagger', '/.htaccess', '/robots.txt',
    '/web.config', '/crossdomain.xml', '/sitemap.xml'
  ]
};

// Set IP yang diblokir secara permanen (oleh admin)
const blockedIPs = new Set();

/**
 * Dapatkan data tracking untuk IP
 */
const getIPData = (ip) => {
  if (!ipTracker.has(ip)) {
    ipTracker.set(ip, {
      requestCount: 0,
      uniquePaths: new Set(),
      firstSeen: Date.now(),
      lastSeen: Date.now(),
      alerts: [],
      blockedUntil: null,
      suspiciousScore: 0
    });
  }
  return ipTracker.get(ip);
};

/**
 * Bersihkan data tracking yang sudah expired
 */
const cleanupTracker = () => {
  const now = Date.now();
  for (const [ip, data] of ipTracker.entries()) {
    if (now - data.lastSeen > 60 * 60 * 1000) { // 1 jam tidak aktif
      ipTracker.delete(ip);
    }
  }
};

// Cleanup setiap 10 menit
setInterval(cleanupTracker, 10 * 60 * 1000);

/**
 * IDS Middleware
 * Mendeteksi anomali perilaku: path scanning, request flooding, IP mencurigakan
 */
const idsMiddleware = (req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const path = req.path;
  const now = Date.now();

  // Skip whitelist
  if (IDS_CONFIG.WHITELIST.includes(ip)) {
    return next();
  }

  // Cek apakah IP diblokir oleh admin
  if (blockedIPs.has(ip)) {
    return res.status(403).json({
      message: 'Akses ditolak. IP Anda telah diblokir.',
      code: 'IP_BLOCKED'
    });
  }

  const data = getIPData(ip);
  data.lastSeen = now;

  // Cek apakah IP sedang dalam masa blokir otomatis
  if (data.blockedUntil && now < data.blockedUntil) {
    const remainingMin = Math.ceil((data.blockedUntil - now) / 1000 / 60);
    return res.status(429).json({
      message: `IP Anda diblokir sementara karena aktivitas mencurigakan. Coba lagi dalam ${remainingMin} menit.`,
      code: 'IP_TEMPORARILY_BLOCKED'
    });
  }

  // Reset window jika sudah expired
  if (now - data.firstSeen > IDS_CONFIG.ANOMALY_WINDOW_MS) {
    data.requestCount = 0;
    data.uniquePaths = new Set();
    data.firstSeen = now;
    data.suspiciousScore = 0;
  }

  data.requestCount++;
  data.uniquePaths.add(path);

  // === Deteksi 1: Path scanning ===
  if (data.uniquePaths.size > IDS_CONFIG.MAX_UNIQUE_PATHS) {
    data.suspiciousScore += 20;
    securityLogger.idsAlert(ip, 'PATH_SCANNING',
      `${data.uniquePaths.size} unique paths in ${IDS_CONFIG.PATH_WINDOW_MS / 1000}s`
    );
  }

  // === Deteksi 2: Akses ke path mencurigakan ===
  const isSuspiciousPath = IDS_CONFIG.SUSPICIOUS_PATHS.some(p =>
    path.toLowerCase().startsWith(p.toLowerCase())
  );
  if (isSuspiciousPath) {
    data.suspiciousScore += 10;
    securityLogger.idsAlert(ip, 'SUSPICIOUS_PATH_ACCESS', `Accessed: ${path}`);
  }

  // === Deteksi 3: Request flooding ===
  if (data.requestCount > IDS_CONFIG.ANOMALY_THRESHOLD) {
    data.suspiciousScore += 15;
    securityLogger.idsAlert(ip, 'REQUEST_FLOODING',
      `${data.requestCount} requests in ${IDS_CONFIG.ANOMALY_WINDOW_MS / 1000}s`
    );
  }

  // === Deteksi 4: Tidak ada User-Agent (kemungkinan bot/scanner) ===
  if (!req.headers['user-agent']) {
    data.suspiciousScore += 5;
  }

  // === Auto-block jika score terlalu tinggi ===
  if (data.suspiciousScore >= 50) {
    data.blockedUntil = now + IDS_CONFIG.BLOCK_DURATION_MS;
    data.suspiciousScore = 0; // Reset setelah diblokir
    securityLogger.idsAlert(ip, 'AUTO_BLOCK',
      `Score ${data.suspiciousScore}, blocked for ${IDS_CONFIG.BLOCK_DURATION_MS / 60000} minutes`
    );
    return res.status(429).json({
      message: 'IP Anda diblokir sementara karena aktivitas mencurigakan.',
      code: 'IP_TEMPORARILY_BLOCKED'
    });
  }

  next();
};

/**
 * Blokir IP secara manual (oleh admin)
 */
const blockIP = (ip) => {
  blockedIPs.add(ip);
};

/**
 * Unblokir IP
 */
const unblockIP = (ip) => {
  blockedIPs.delete(ip);
  if (ipTracker.has(ip)) {
    const data = ipTracker.get(ip);
    data.blockedUntil = null;
    data.suspiciousScore = 0;
  }
};

/**
 * Dapatkan statistik IDS
 */
const getIDSStats = () => {
  const stats = {
    totalTrackedIPs: ipTracker.size,
    permanentlyBlockedIPs: Array.from(blockedIPs),
    temporarilyBlockedIPs: [],
    highRiskIPs: []
  };

  const now = Date.now();
  for (const [ip, data] of ipTracker.entries()) {
    if (data.blockedUntil && now < data.blockedUntil) {
      stats.temporarilyBlockedIPs.push({
        ip,
        blockedUntil: new Date(data.blockedUntil).toISOString(),
        suspiciousScore: data.suspiciousScore
      });
    }
    if (data.suspiciousScore >= 20) {
      stats.highRiskIPs.push({
        ip,
        score: data.suspiciousScore,
        requestCount: data.requestCount,
        uniquePaths: data.uniquePaths.size
      });
    }
  }

  return stats;
};

module.exports = { idsMiddleware, blockIP, unblockIP, getIDSStats, blockedIPs, ipTracker };
