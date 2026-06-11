const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { check, validationResult } = require('express-validator');
const Laporan = require('../models/Laporan');
const { protect, authorize } = require('../middleware/auth');
const { upload, validateUploadedFile, handleUploadError } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiter');
const { securityLogger } = require('../utils/logger');

// ============================================================
// GET /api/laporan — Semua laporan (admin/superadmin only)
// ============================================================
router.get('/', protect, authorize('admin', 'superadmin'), async (req, res) => {
  try {
    const laporan = await Laporan.findAll({
      include: [{ association: 'User', attributes: ['name', 'email', 'location'] }],
      order: [['tanggalLaporan', 'DESC']]
    });
    res.json(laporan);
  } catch (err) {
    securityLogger.serverError(err, req.path, req.ip);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/laporan/admin/:userId — Laporan untuk admin tertentu
// ============================================================
router.get('/admin/:userId', protect, authorize('admin', 'superadmin'), async (req, res) => {
  try {
    const laporan = await Laporan.findAll({
      where: { userId: req.params.userId },
      include: [{ association: 'User', attributes: ['name', 'email', 'location'] }],
      order: [['tanggalLaporan', 'DESC']]
    });
    res.json(laporan);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/laporan/user — Laporan milik user yang login
// ============================================================
router.get('/user', protect, async (req, res) => {
  try {
    const laporan = await Laporan.findAll({
      where: { userId: req.user.id },
      order: [['tanggalLaporan', 'DESC']]
    });
    res.json(laporan);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/laporan/lokasi/:lokasi
// ============================================================
router.get('/lokasi/:lokasi', protect, async (req, res) => {
  try {
    const laporan = await Laporan.findAll({
      where: { lokasi: req.params.lokasi },
      include: [{ association: 'User', attributes: ['name'] }],
      order: [['tanggalLaporan', 'DESC']]
    });
    res.json(laporan);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/laporan/:id — Detail laporan
// ============================================================
router.get('/:id', protect, async (req, res) => {
  try {
    const laporan = await Laporan.findByPk(req.params.id, {
      include: [{ association: 'User', attributes: ['name', 'email', 'location'] }]
    });

    if (!laporan) {
      return res.status(404).json({ message: 'Laporan tidak ditemukan.' });
    }

    // Hanya pemilik, admin, atau superadmin yang bisa lihat detail
    if (laporan.userId !== req.user.id && !['admin', 'superadmin'].includes(req.user.role)) {
      securityLogger.accessDenied(req.user.id, req.path, req.ip, req.user.role);
      return res.status(403).json({ message: 'Tidak diizinkan.' });
    }

    res.json(laporan);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/laporan — Buat laporan baru (dengan file upload)
// ============================================================
router.post('/',
  protect,
  uploadLimiter,
  upload.single('gambar'),  // Multer: field name 'gambar'
  handleUploadError,
  validateUploadedFile,
  [
    check('judul', 'Judul harus diisi').notEmpty().trim().isLength({ max: 255 }),
    check('deskripsi', 'Deskripsi harus diisi').notEmpty().trim().isLength({ max: 2000 }),
    check('lokasi', 'Lokasi harus diisi').notEmpty().trim().isLength({ max: 255 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // Hapus file yang sudah upload jika validasi gagal
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ errors: errors.array() });
    }

    const { judul, deskripsi, lokasi } = req.body;

    // Path gambar (relatif dari public)
    const gambarPath = req.file ? `/uploads/${req.file.filename}` : null;

    try {
      const laporan = await Laporan.create({
        judul,
        deskripsi,
        lokasi,
        gambar: gambarPath,
        userId: req.user.id
      });

      res.status(201).json(laporan);
    } catch (err) {
      if (req.file) fs.unlinkSync(req.file.path);
      securityLogger.serverError(err, req.path, req.ip);
      res.status(500).json({ message: 'Server error.' });
    }
  }
);

// ============================================================
// PUT /api/laporan/:id/status — Update status (admin/superadmin)
// ============================================================
router.put('/:id/status', protect, authorize('admin', 'superadmin'), async (req, res) => {
  const { status } = req.body;

  if (!['pending', 'process', 'resolved'].includes(status)) {
    return res.status(400).json({ message: 'Status tidak valid.' });
  }

  try {
    const laporan = await Laporan.findByPk(req.params.id);
    if (!laporan) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });

    laporan.status = status;
    await laporan.save();

    res.json(laporan);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// PUT /api/laporan/:id — Update laporan (pemilik saja)
// ============================================================
router.put('/:id', protect, upload.single('gambar'), handleUploadError, validateUploadedFile, [
  check('judul').optional().trim().notEmpty().isLength({ max: 255 }),
  check('deskripsi').optional().trim().notEmpty().isLength({ max: 2000 }),
  check('lokasi').optional().trim().notEmpty().isLength({ max: 255 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const laporan = await Laporan.findByPk(req.params.id);
    if (!laporan) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });

    if (laporan.userId !== req.user.id) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(403).json({ message: 'Tidak diizinkan.' });
    }

    // Hapus file lama jika ada file baru
    if (req.file && laporan.gambar) {
      const oldPath = path.join(__dirname, '../', laporan.gambar);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    laporan.judul = req.body.judul || laporan.judul;
    laporan.deskripsi = req.body.deskripsi || laporan.deskripsi;
    laporan.lokasi = req.body.lokasi || laporan.lokasi;
    if (req.file) laporan.gambar = `/uploads/${req.file.filename}`;

    await laporan.save();
    res.json(laporan);
  } catch (err) {
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// DELETE /api/laporan/:id
// ============================================================
router.delete('/:id', protect, async (req, res) => {
  try {
    const laporan = await Laporan.findByPk(req.params.id);
    if (!laporan) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });

    if (laporan.userId !== req.user.id && !['admin', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Tidak diizinkan.' });
    }

    // Hapus file gambar jika ada
    if (laporan.gambar) {
      const filePath = path.join(__dirname, '../', laporan.gambar);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await laporan.destroy();
    res.json({ message: 'Laporan berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;