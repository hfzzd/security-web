const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';

// Pastikan key dan IV 32 dan 16 bytes
const getKey = () => {
  const key = process.env.ENCRYPTION_KEY || 'SampahKita2024EncryptionKey32ch!';
  return Buffer.from(key.padEnd(32).substring(0, 32), 'utf8');
};

const getIV = () => {
  const iv = process.env.ENCRYPTION_IV || 'SampahKitaIV16ch';
  return Buffer.from(iv.padEnd(16).substring(0, 16), 'utf8');
};

/**
 * Enkripsi data sensitif menggunakan AES-256-CBC
 * @param {string} text - Teks yang akan dienkripsi
 * @returns {string} - Teks terenkripsi dalam format hex:iv
 */
const encrypt = (text) => {
  if (!text) return null;
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
    let encrypted = cipher.update(String(text), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return `${iv.toString('hex')}:${encrypted}`;
  } catch (err) {
    console.error('Encryption error:', err.message);
    return text; // fallback
  }
};

/**
 * Dekripsi data sensitif
 * @param {string} encryptedText - Teks dalam format hex:iv
 * @returns {string} - Teks asli
 */
const decrypt = (encryptedText) => {
  if (!encryptedText) return null;
  if (!encryptedText.includes(':')) return encryptedText; // belum dienkripsi
  try {
    const [ivHex, encrypted] = encryptedText.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Decryption error:', err.message);
    return encryptedText; // fallback
  }
};

/**
 * Hash data satu arah (untuk audit trails)
 * @param {string} data 
 * @returns {string}
 */
const hash = (data) => {
  return crypto.createHash('sha256').update(String(data)).digest('hex');
};

/**
 * Generate secure random token
 * @param {number} bytes 
 * @returns {string}
 */
const generateSecureToken = (bytes = 32) => {
  return crypto.randomBytes(bytes).toString('hex');
};

module.exports = { encrypt, decrypt, hash, generateSecureToken };
