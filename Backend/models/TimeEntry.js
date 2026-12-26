const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// One stretch of work on a task. endedAt is empty while the timer is running.
module.exports = sequelize.define('TimeEntry', {
  taskId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  startedAt: { type: DataTypes.DATE, allowNull: false },
  endedAt: { type: DataTypes.DATE },
});
