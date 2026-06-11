const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const User = require('./User');

const Laporan = sequelize.define('Laporan', {
  judul: {
    type: DataTypes.STRING,
    allowNull: false
  },
  deskripsi: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  lokasi: {
    type: DataTypes.STRING,
    allowNull: false
  },
  gambar: {
    type: DataTypes.STRING,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('pending', 'process', 'resolved'),
    defaultValue: 'pending'
  },
  tanggalLaporan: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
});

// Relasi dengan User
Laporan.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Laporan, { foreignKey: 'userId' });

module.exports = Laporan;