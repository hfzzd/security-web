const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const User = require('./User');

const AdminTask = sequelize.define('AdminTask', {
  adminId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  area: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('active', 'completed', 'cancelled'),
    defaultValue: 'active'
  }
});

AdminTask.belongsTo(User, { foreignKey: 'adminId', as: 'admin' });
User.hasMany(AdminTask, { foreignKey: 'adminId' });

module.exports = AdminTask;
