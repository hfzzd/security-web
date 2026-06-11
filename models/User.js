const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: { notEmpty: true, len: [2, 100] }
  },
  email: {
    type: DataTypes.STRING(255),
    unique: true,
    allowNull: false,
    validate: { isEmail: true }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  role: {
    type: DataTypes.ENUM('user', 'admin', 'superadmin'),
    defaultValue: 'user',
    allowNull: false
  },
  location: {
    type: DataTypes.STRING(255),
    allowNull: true,
    get() {
      const rawValue = this.getDataValue('location');
      if (!rawValue) return null;
      const { decrypt } = require('../utils/encryption');
      return decrypt(rawValue);
    },
    set(value) {
      if (!value) {
        this.setDataValue('location', null);
      } else {
        const { encrypt } = require('../utils/encryption');
        this.setDataValue('location', encrypt(value));
      }
    }
  },

  // === Keamanan: 2FA ===
  twoFactorSecret: {
    type: DataTypes.STRING(255),
    allowNull: true,
    get() {
      const rawValue = this.getDataValue('twoFactorSecret');
      if (!rawValue) return null;
      const { decrypt } = require('../utils/encryption');
      return decrypt(rawValue);
    },
    set(value) {
      if (!value) {
        this.setDataValue('twoFactorSecret', null);
      } else {
        const { encrypt } = require('../utils/encryption');
        this.setDataValue('twoFactorSecret', encrypt(value));
      }
    }
  },
  twoFactorEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },

  // === Keamanan: Session & Token ===
  refreshToken: {
    type: DataTypes.TEXT,
    allowNull: true
  },

  // === Keamanan: Brute Force Prevention ===
  loginAttempts: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  lockUntil: {
    type: DataTypes.DATE,
    allowNull: true
  },

  // === Monitoring ===
  lastLogin: {
    type: DataTypes.DATE,
    allowNull: true
  },
  lastLoginIP: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  // Timestamps otomatis (createdAt, updatedAt)
  timestamps: true,

  // Hindari expose data sensitif secara default
  defaultScope: {
    attributes: {
      exclude: ['password', 'twoFactorSecret', 'refreshToken']
    }
  },
  scopes: {
    // Scope dengan password (untuk login)
    withPassword: {
      attributes: { include: ['password'] }
    },
    // Scope dengan 2FA secret (untuk setup 2FA)
    with2FA: {
      attributes: { include: ['twoFactorSecret', 'twoFactorEnabled'] }
    }
  }
});

module.exports = User;