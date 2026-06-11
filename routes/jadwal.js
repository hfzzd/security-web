const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const Jadwal = require('../models/Jadwal');
const { protect, authorize } = require('../middleware/auth');
const { securityLogger } = require('../utils/logger');

const ALLOWED_STATUSES = ['Terjadwal', 'Selesai', 'Dibatalkan'];

// ============================================================
// GET /api/jadwal — Semua jadwal (admin/superadmin)
// ============================================================
router.get('/', protect, authorize('admin', 'superadmin'), async (req, res) => {
  try {
    const jadwal = await Jadwal.findAll({
      include: [{ association: 'User', attributes: ['name', 'email', 'location'] }],
      order: [['tanggal', 'ASC'], ['waktu', 'ASC']]
    });
    res.json(jadwal);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/jadwal/user — Jadwal milik user yang login
// ============================================================
router.get('/user', protect, async (req, res) => {
  try {
    const jadwal = await Jadwal.findAll({
      where: { userId: req.user.id },
      order: [['tanggal', 'ASC'], ['waktu', 'ASC']]
    });
    res.json(jadwal);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/jadwal/lokasi/:lokasi
// ============================================================
router.get('/lokasi/:lokasi', protect, async (req, res) => {
  try {
    const jadwal = await Jadwal.findAll({
      where: { lokasi: req.params.lokasi },
      include: [{ association: 'User', attributes: ['name'] }],
      order: [['tanggal', 'ASC'], ['waktu', 'ASC']]
    });
    res.json(jadwal);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/jadwal/:id — Detail jadwal
// ============================================================
router.get('/:id', protect, async (req, res) => {
  try {
    const jadwal = await Jadwal.findByPk(req.params.id, {
      include: [{ association: 'User', attributes: ['name', 'email', 'location'] }]
    });

    if (!jadwal) return res.status(404).json({ message: 'Jadwal tidak ditemukan.' });

    if (jadwal.userId !== req.user.id && !['admin', 'superadmin'].includes(req.user.role)) {
      securityLogger.accessDenied(req.user.id, req.path, req.ip, req.user.role);
      return res.status(403).json({ message: 'Tidak diizinkan.' });
    }

    res.json(jadwal);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/jadwal — Buat jadwal baru
// ============================================================
router.post('/', [
  protect,
  check('tanggal', 'Tanggal harus diisi dan valid').notEmpty().isDate(),
  check('waktu', 'Waktu harus diisi').notEmpty().matches(/^([01]\d|2[0-3]):([0-5]\d)$/),
  check('lokasi', 'Lokasi harus diisi').notEmpty().trim().isLength({ max: 255 }),
  check('keterangan').optional().trim().isLength({ max: 500 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { tanggal, waktu, lokasi, keterangan } = req.body;

  try {
    const jadwal = await Jadwal.create({
      tanggal,
      waktu,
      lokasi,
      keterangan,
      userId: req.user.id // Selalu dari token, bukan dari body
    });
    res.status(201).json(jadwal);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// PATCH /api/jadwal/:id — Update jadwal (admin/superadmin)
// ============================================================
router.patch('/:id', [
  protect,
  authorize('admin', 'superadmin'),
  check('status').optional().isIn(ALLOWED_STATUSES).withMessage('Status tidak valid'),
  check('keterangan').optional().trim().isLength({ max: 500 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { tanggal, waktu, lokasi, status, keterangan } = req.body;

  try {
    const jadwal = await Jadwal.findByPk(req.params.id);
    if (!jadwal) return res.status(404).json({ message: 'Jadwal tidak ditemukan.' });

    if (tanggal) jadwal.tanggal = tanggal;
    if (waktu) jadwal.waktu = waktu;
    if (lokasi) jadwal.lokasi = lokasi;
    if (status) jadwal.status = status;
    if (keterangan !== undefined) jadwal.keterangan = keterangan;

    await jadwal.save();
    res.json({ success: true, message: 'Jadwal berhasil diperbarui.', data: jadwal });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// PATCH /api/jadwal/:id/status — Update status jadwal
// ============================================================
router.patch('/:id/status', protect, authorize('admin', 'superadmin'), [
  check('status', 'Status harus diisi').notEmpty().isIn(ALLOWED_STATUSES)
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const jadwal = await Jadwal.findByPk(req.params.id);
    if (!jadwal) return res.status(404).json({ message: 'Jadwal tidak ditemukan.' });

    jadwal.status = req.body.status;
    if (req.body.keterangan) jadwal.keterangan = req.body.keterangan;
    await jadwal.save();

    res.json({ success: true, message: 'Status jadwal berhasil diperbarui.', data: jadwal });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// DELETE /api/jadwal/:id — Hapus jadwal
// ============================================================
router.delete('/:id', protect, async (req, res) => {
  try {
    const jadwal = await Jadwal.findByPk(req.params.id);
    if (!jadwal) return res.status(404).json({ message: 'Jadwal tidak ditemukan.' });

    if (jadwal.userId !== req.user.id && !['admin', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Tidak diizinkan.' });
    }

    await jadwal.destroy();
    res.json({ message: 'Jadwal berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;