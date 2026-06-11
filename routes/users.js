const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const SecurityLog = require('../models/SecurityLog');
const { check, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const { securityLogger } = require('../utils/logger');

const router = express.Router();
const SALT_ROUNDS = 12;

// Middleware: superadmin only
const superAdminOnly = authorize('superadmin');

// ============================================================
// GET /api/users — Semua user (superadmin)
// ============================================================
router.get('/', protect, superAdminOnly, async (req, res) => {
  try {
    const users = await User.findAll({
      order: [['createdAt', 'DESC']]
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// GET /api/users/:id — User by ID (superadmin)
// ============================================================
router.get('/:id', protect, superAdminOnly, async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan.' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/users — Tambah user baru (superadmin)
// ============================================================
router.post('/', [
  protect,
  superAdminOnly,
  check('name', 'Nama harus diisi').notEmpty().trim().isLength({ min: 2, max: 100 }),
  check('email', 'Email tidak valid').isEmail().normalizeEmail(),
  check('password', 'Password minimal 8 karakter').isLength({ min: 8 }),
  check('password', 'Password harus mengandung huruf besar').matches(/[A-Z]/),
  check('password', 'Password harus mengandung huruf kecil').matches(/[a-z]/),
  check('password', 'Password harus mengandung angka').matches(/\d/),
  check('location', 'Lokasi harus diisi').notEmpty().trim().isLength({ max: 255 }),
  check('role', 'Role tidak valid').isIn(['user', 'admin', 'superadmin'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, email, password, location, role } = req.body;

  try {
    const existing = await User.unscoped().findOne({ where: { email } });
    if (existing) return res.status(400).json({ message: 'Email sudah terdaftar.' });

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const newUser = await User.create({ name, email, password: hashedPassword, location, role });

    // Log role assignment
    if (role !== 'user') {
      securityLogger.roleChanged(req.user.id, newUser.id, 'user', role, req.ip);
    }

    await SecurityLog.create({
      event: 'ADMIN',
      action: 'USER_CREATED',
      userId: req.user.id,
      ip: req.ip,
      details: JSON.stringify({ createdUserId: newUser.id, email, role }),
      severity: 'info'
    });

    res.status(201).json({
      message: 'User berhasil dibuat.',
      user: { id: newUser.id, name: newUser.name, email: newUser.email, location: newUser.location, role: newUser.role }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// PUT /api/users/:id — Update user (superadmin)
// ============================================================
router.put('/:id', [
  protect,
  superAdminOnly,
  check('name').optional().trim().notEmpty().isLength({ min: 2, max: 100 }),
  check('email').optional().isEmail().normalizeEmail(),
  check('location').optional().trim().notEmpty().isLength({ max: 255 }),
  check('role').optional().isIn(['user', 'admin', 'superadmin'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, email, password, location, role } = req.body;

  try {
    const user = await User.unscoped().findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan.' });

    // Cek email unik
    if (email && email !== user.email) {
      const existing = await User.unscoped().findOne({ where: { email } });
      if (existing) return res.status(400).json({ message: 'Email sudah digunakan.' });
    }

    const oldRole = user.role;
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (location) updateData.location = location;
    if (role) updateData.role = role;
    if (password) {
      updateData.password = await bcrypt.hash(password, SALT_ROUNDS);
    }

    await user.update(updateData);

    // Log role change
    if (role && role !== oldRole) {
      securityLogger.roleChanged(req.user.id, user.id, oldRole, role, req.ip);
      await SecurityLog.create({
        event: 'ADMIN',
        action: 'ROLE_CHANGED',
        userId: req.user.id,
        ip: req.ip,
        details: JSON.stringify({ targetUserId: user.id, oldRole, newRole: role }),
        severity: 'warn'
      });
    }

    res.json({
      message: 'User berhasil diupdate.',
      user: { id: user.id, name: user.name, email: user.email, location: user.location, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// DELETE /api/users/:id — Hapus user (superadmin)
// ============================================================
router.delete('/:id', protect, superAdminOnly, async (req, res) => {
  try {
    const user = await User.unscoped().findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan.' });

    if (user.id === req.user.id) {
      return res.status(400).json({ message: 'Tidak dapat menghapus akun sendiri.' });
    }

    await SecurityLog.create({
      event: 'ADMIN',
      action: 'USER_DELETED',
      userId: req.user.id,
      ip: req.ip,
      details: JSON.stringify({ deletedUserId: user.id, email: user.email }),
      severity: 'warn'
    });

    await user.destroy();
    res.json({ message: 'User berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ============================================================
// POST /api/users/:id/toggle-active — Aktifkan/nonaktifkan user
// ============================================================
router.post('/:id/toggle-active', protect, superAdminOnly, async (req, res) => {
  try {
    const user = await User.unscoped().findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan.' });
    if (user.id === req.user.id) return res.status(400).json({ message: 'Tidak dapat menonaktifkan akun sendiri.' });

    await user.update({ isActive: !user.isActive });

    await SecurityLog.create({
      event: 'ADMIN',
      action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      userId: req.user.id,
      ip: req.ip,
      details: JSON.stringify({ targetUserId: user.id }),
      severity: 'warn'
    });

    res.json({ message: `User berhasil ${user.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`, isActive: user.isActive });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;