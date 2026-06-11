const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const AdminTask = require('../models/AdminTask');
const SecurityLog = require('../models/SecurityLog');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('superadmin'));

// ============================================================
// GET /api/admin-tasks — Semua tugas admin
// ============================================================
router.get('/admin-tasks', async (req, res) => {
  try {
    const tasks = await AdminTask.findAll({
      include: [{ association: 'admin', attributes: ['name', 'email'] }],
      order: [['createdAt', 'DESC']]
    });
    const result = tasks.map(t => ({
      id: t.id,
      admin: t.admin ? t.admin.name : 'Unknown',
      adminId: t.adminId,
      area: t.area,
      description: t.description,
      status: t.status,
      createdAt: t.createdAt
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/admin-tasks/:id — Detail tugas admin
// ============================================================
router.get('/admin-tasks/:id', async (req, res) => {
  try {
    const task = await AdminTask.findByPk(req.params.id, {
      include: [{ association: 'admin', attributes: ['name', 'email'] }]
    });
    if (!task) return res.status(404).json({ message: 'Tugas tidak ditemukan.' });
    res.json({
      id: task.id,
      admin: task.admin ? task.admin.name : 'Unknown',
      adminId: task.adminId,
      area: task.area,
      description: task.description,
      status: task.status
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/admin-tasks — Buat tugas admin baru
// ============================================================
router.post('/admin-tasks', [
  check('adminId', 'Admin harus diisi').notEmpty().isInt(),
  check('area', 'Area harus diisi').notEmpty().trim().isLength({ max: 255 }),
  check('description', 'Deskripsi maksimal 1000 karakter').optional().trim().isLength({ max: 1000 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const task = await AdminTask.create({
      adminId: req.body.adminId,
      area: req.body.area,
      description: req.body.description || ''
    });
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// PUT /api/admin-tasks/:id — Update tugas admin
// ============================================================
router.put('/admin-tasks/:id', [
  check('area').optional().trim().notEmpty().isLength({ max: 255 }),
  check('description').optional().trim().isLength({ max: 1000 }),
  check('status').optional().isIn(['active', 'completed', 'cancelled'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const task = await AdminTask.findByPk(req.params.id);
    if (!task) return res.status(404).json({ message: 'Tugas tidak ditemukan.' });

    if (req.body.area) task.area = req.body.area;
    if (req.body.description !== undefined) task.description = req.body.description;
    if (req.body.status) task.status = req.body.status;

    await task.save();
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// DELETE /api/admin-tasks/:id — Hapus tugas admin
// ============================================================
router.delete('/admin-tasks/:id', async (req, res) => {
  try {
    const task = await AdminTask.findByPk(req.params.id);
    if (!task) return res.status(404).json({ message: 'Tugas tidak ditemukan.' });

    await task.destroy();
    res.json({ message: 'Tugas berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/system-logs — Log aktivitas sistem
// ============================================================
router.get('/system-logs', async (req, res) => {
  try {
    const logs = await SecurityLog.findAll({
      include: [{ model: User, attributes: ['name', 'email'], required: false }],
      order: [['createdAt', 'DESC']],
      limit: 100
    });
    const result = logs.map(log => ({
      id: log.id,
      datetime: log.createdAt,
      user: log.User ? log.User.name : 'System',
      activity: log.action,
      detail: log.details
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
