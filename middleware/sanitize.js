const sanitizeHtml = require('sanitize-html');

// Konfigurasi sanitize-html: hanya izinkan tag yang aman
const SANITIZE_OPTIONS = {
  allowedTags: [], // Tidak ada tag HTML yang diizinkan
  allowedAttributes: {},
  disallowedTagsMode: 'discard'
};

/**
 * Sanitasi string dari HTML/XSS
 * @param {string} str 
 * @returns {string}
 */
const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  return sanitizeHtml(str, SANITIZE_OPTIONS).trim();
};

/**
 * Rekursif sanitasi semua field dalam object
 * @param {*} obj 
 * @returns {*}
 */
const sanitizeObject = (obj, depth = 0) => {
  if (depth > 5) return obj;
  if (typeof obj === 'string') return sanitizeString(obj);
  if (Array.isArray(obj)) return obj.map(item => sanitizeObject(item, depth + 1));
  if (typeof obj === 'object' && obj !== null) {
    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      // Jangan sanitasi field password (bisa merusak karakter khusus)
      if (['password', 'confirmPassword', 'newPassword', 'oldPassword', 'token', 'refreshToken'].includes(key)) {
        sanitized[key] = value;
      } else {
        sanitized[key] = sanitizeObject(value, depth + 1);
      }
    }
    return sanitized;
  }
  return obj;
};

/**
 * Express middleware untuk sanitasi input
 */
const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  next();
};

module.exports = { sanitizeInput, sanitizeString, sanitizeObject };
