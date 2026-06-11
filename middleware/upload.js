const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { securityLogger } = require('../utils/logger');

// Buat folder uploads jika belum ada
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Tipe file yang diizinkan
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp'
];

// Magic bytes untuk validasi tipe file (mencegah MIME spoofing)
const FILE_SIGNATURES = {
  'image/jpeg': [
    [0xFF, 0xD8, 0xFF] // JPEG/JPG
  ],
  'image/png': [
    [0x89, 0x50, 0x4E, 0x47] // PNG
  ],
  'image/gif': [
    [0x47, 0x49, 0x46, 0x38] // GIF87a / GIF89a
  ],
  'image/webp': [
    [0x52, 0x49, 0x46, 0x46] // RIFF (WebP)
  ]
};

/**
 * Validasi magic bytes file
 * @param {Buffer} buffer - Buffer file
 * @param {string} mimeType - MIME type yang diklaim
 * @returns {boolean}
 */
const validateMagicBytes = (buffer, mimeType) => {
  const signatures = FILE_SIGNATURES[mimeType];
  if (!signatures) return false;
  return signatures.some(sig =>
    sig.every((byte, i) => buffer[i] === byte)
  );
};

// Konfigurasi penyimpanan multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate nama file yang aman (random + timestamp + sanitized extension)
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext) ? ext : '.jpg';
    const randomName = crypto.randomBytes(16).toString('hex');
    const filename = `${Date.now()}-${randomName}${safeExt}`;
    cb(null, filename);
  }
});

// Filter file
const fileFilter = (req, file, cb) => {
  const ip = req.ip || 'unknown';
  const userId = req.user ? req.user.id : 'anonymous';

  // Cek MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    securityLogger.suspiciousUpload(userId, file.originalname, file.mimetype, ip);
    return cb(new Error(`Tipe file tidak diizinkan: ${file.mimetype}. Hanya gambar yang diperbolehkan.`), false);
  }

  // Cek ekstensi file
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
  if (!allowedExts.includes(ext)) {
    securityLogger.suspiciousUpload(userId, file.originalname, file.mimetype, ip);
    return cb(new Error(`Ekstensi file tidak diizinkan: ${ext}`), false);
  }

  cb(null, true);
};

// Konfigurasi multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB
    files: 1, // Maksimum 1 file per request
    fields: 10,
    fieldSize: 1024 * 1024 // 1MB untuk field text
  }
});

/**
 * Middleware validasi magic bytes setelah upload
 * Harus dijalankan setelah multer
 */
const validateUploadedFile = (req, res, next) => {
  if (!req.file) return next();

  const filePath = req.file.path;
  const mimeType = req.file.mimetype;
  const ip = req.ip || 'unknown';
  const userId = req.user ? req.user.id : 'anonymous';

  try {
    // Baca 8 byte pertama untuk cek magic bytes
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(8);
    fs.readSync(fd, buffer, 0, 8, 0);
    fs.closeSync(fd);

    if (!validateMagicBytes(buffer, mimeType)) {
      // Hapus file yang tidak valid
      fs.unlinkSync(filePath);
      securityLogger.suspiciousUpload(userId, req.file.originalname, mimeType, ip);
      return res.status(400).json({
        message: 'File tidak valid. Magic bytes tidak sesuai dengan tipe file yang diklaim.',
        code: 'INVALID_FILE'
      });
    }

    next();
  } catch (err) {
    // Hapus file jika ada error
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return res.status(500).json({ message: 'Error memvalidasi file upload.' });
  }
};

/**
 * Error handler untuk multer
 */
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: `Ukuran file terlalu besar. Maksimum ${(parseInt(process.env.MAX_FILE_SIZE) || 5242880) / 1024 / 1024}MB.`,
        code: 'FILE_TOO_LARGE'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ message: 'Hanya boleh upload 1 file per request.', code: 'TOO_MANY_FILES' });
    }
    return res.status(400).json({ message: `Upload error: ${err.message}`, code: 'UPLOAD_ERROR' });
  }
  if (err) {
    return res.status(400).json({ message: err.message, code: 'UPLOAD_ERROR' });
  }
  next();
};

module.exports = { upload, validateUploadedFile, handleUploadError };
