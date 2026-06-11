/**
 * Model PasswordResetToken
 * Menyimpan token reset password yang di-hash (tidak pernah simpan raw token)
 */

const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const PasswordResetToken = sequelize.define('PasswordResetToken', {
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'ID user pemilik token'
  },
  tokenHash: {
    type: DataTypes.STRING(64),
    allowNull: false,
    unique: true,
    comment: 'SHA-256 hash dari token. Token asli dikirim via email, tidak disimpan.'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: 'Waktu kadaluarsa token'
  },
  used: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Apakah token sudah digunakan (one-time use)'
  },
  ip: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'IP yang melakukan request reset'
  }
}, {
  timestamps: true,
  updatedAt: false,
  indexes: [
    { fields: ['userId'] },
    { fields: ['tokenHash'] },
    { fields: ['expiresAt'] }
  ]
});

module.exports = PasswordResetToken;
