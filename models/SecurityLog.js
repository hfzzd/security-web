const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const SecurityLog = sequelize.define('SecurityLog', {
  event: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: 'Tipe event: AUTH, AUTHZ, WAF, IDS, UPLOAD, SYSTEM, RATELIMIT'
  },
  action: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: 'Aksi spesifik: LOGIN_SUCCESS, WAF_BLOCKED, etc.'
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'ID user yang terlibat (null jika belum login)'
  },
  ip: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  userAgent: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  path: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  method: {
    type: DataTypes.STRING(10),
    allowNull: true
  },
  statusCode: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  details: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Detail tambahan dalam format JSON string'
  },
  severity: {
    type: DataTypes.ENUM('info', 'warn', 'error', 'critical'),
    defaultValue: 'info'
  }
}, {
  timestamps: true,
  updatedAt: false, // Log tidak perlu diupdate
  indexes: [
    { fields: ['event'] },
    { fields: ['action'] },
    { fields: ['ip'] },
    { fields: ['userId'] },
    { fields: ['severity'] },
    { fields: ['createdAt'] }
  ]
});

module.exports = SecurityLog;
