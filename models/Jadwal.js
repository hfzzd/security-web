const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const User = require('./User');

const Jadwal = sequelize.define('Jadwal', {
  tanggal: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  waktu: {
    type: DataTypes.TIME,
    allowNull: false
  },
  lokasi: {
    type: DataTypes.STRING,
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('Terjadwal', 'Selesai', 'Dibatalkan'),
    defaultValue: 'Terjadwal'
  },
  keterangan: {
    type: DataTypes.TEXT,
    allowNull: true
  }
});

// Relasi dengan User
Jadwal.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Jadwal, { foreignKey: 'userId' });

module.exports = Jadwal;