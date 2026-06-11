const { securityLogger } = require('../utils/logger');

// Pola serangan yang dideteksi WAF
const ATTACK_PATTERNS = {
  SQL_INJECTION: [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
    /('|('')|;|--|\/\*|\*\/|xp_|0x[0-9a-fA-F]+)/g,
    /(OR|AND)\s+[\d\w'"]+\s*=\s*[\d\w'"]+/gi,
    /SLEEP\s*\(\s*\d+\s*\)/gi,
    /WAITFOR\s+DELAY/gi,
    /benchmark\s*\(.*?,.*?\)/gi,
  ],
  XSS: [
    /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
    /javascript\s*:/gi,
    /on\w+\s*=\s*["']?[^"'>]*/gi,
    /<iframe[\s\S]*?>/gi,
    /<object[\s\S]*?>/gi,
    /eval\s*\(/gi,
    /document\.(cookie|location|write)/gi,
    /window\.(location|open)/gi,
    /<img[^>]+src\s*=\s*["']?javascript:/gi,
  ],
  PATH_TRAVERSAL: [
    /\.\.\/|\.\.\\|\%2e\%2e\%2f|\%2e\%2e\/|\.\.%2f/gi,
    /\/etc\/passwd|\/etc\/shadow|\/proc\/self/gi,
    /c:\\windows\\system32|c:\\boot\.ini/gi,
  ],
  COMMAND_INJECTION: [
    /[;&|`$].*?(cat|ls|whoami|id|pwd|wget|curl|nc|bash|sh|python|perl|ruby)/gi,
    /\$\((.*?)\)/g,
    /`(.*?)`/g,
  ],
  LDAP_INJECTION: [
    /[*)(\\]/g,
  ]
};

// Cek apakah string mengandung pola serangan
const checkForAttack = (value, patterns) => {
  if (typeof value !== 'string') return null;
  for (const [attackType, patternList] of Object.entries(patterns)) {
    for (const pattern of patternList) {
      if (pattern.test(value)) {
        pattern.lastIndex = 0; // Reset regex state
        return attackType;
      }
      pattern.lastIndex = 0;
    }
  }
  return null;
};

// Rekursif cek object
const scanObject = (obj, patterns, depth = 0) => {
  if (depth > 5) return null; // Cegah rekursi terlalu dalam
  if (typeof obj === 'string') {
    return checkForAttack(obj, patterns);
  }
  if (typeof obj === 'object' && obj !== null) {
    for (const key of Object.keys(obj)) {
      // Cek key
      const keyAttack = checkForAttack(key, patterns);
      if (keyAttack) return keyAttack;
      // Cek value
      const valAttack = scanObject(obj[key], patterns, depth + 1);
      if (valAttack) return valAttack;
    }
  }
  return null;
};

/**
 * WAF Middleware
 * Mendeteksi dan memblokir serangan umum: SQLi, XSS, Path Traversal, Command Injection
 */
const wafMiddleware = (req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress;
  const path = req.path;

  // Scan URL params
  const urlAttack = checkForAttack(req.url, ATTACK_PATTERNS);
  if (urlAttack) {
    securityLogger.wafBlocked(ip, path, urlAttack, req.url);
    return res.status(403).json({
      message: 'Permintaan diblokir oleh firewall. Payload berbahaya terdeteksi.',
      code: 'WAF_BLOCKED'
    });
  }

  // Scan query parameters
  const queryStr = JSON.stringify(req.query);
  const queryAttack = scanObject(req.query, ATTACK_PATTERNS);
  if (queryAttack) {
    securityLogger.wafBlocked(ip, path, queryAttack, queryStr);
    return res.status(403).json({
      message: 'Permintaan diblokir oleh firewall. Parameter tidak aman.',
      code: 'WAF_BLOCKED'
    });
  }

  // Scan request body
  if (req.body && typeof req.body === 'object') {
    const bodyStr = JSON.stringify(req.body);
    // Skip scan untuk password (sudah di-hash, false positive)
    const bodyToScan = { ...req.body };
    delete bodyToScan.password;
    delete bodyToScan.confirmPassword;
    delete bodyToScan.newPassword;
    delete bodyToScan.token; // JWT tokens bisa trigger false positive

    const bodyAttack = scanObject(bodyToScan, ATTACK_PATTERNS);
    if (bodyAttack) {
      securityLogger.wafBlocked(ip, path, bodyAttack, bodyStr.substring(0, 200));
      return res.status(403).json({
        message: 'Permintaan diblokir oleh firewall. Body tidak aman.',
        code: 'WAF_BLOCKED'
      });
    }
  }

  // Cek User-Agent mencurigakan
  const userAgent = req.headers['user-agent'] || '';
  const suspiciousUAs = ['sqlmap', 'nikto', 'nmap', 'masscan', 'nessus', 'openvas', 'metasploit'];
  const isSuspiciousUA = suspiciousUAs.some(ua => userAgent.toLowerCase().includes(ua));
  if (isSuspiciousUA) {
    securityLogger.wafBlocked(ip, path, 'SCANNER_DETECTED', userAgent);
    return res.status(403).json({
      message: 'Akses ditolak.',
      code: 'WAF_BLOCKED'
    });
  }

  next();
};

module.exports = { wafMiddleware };
