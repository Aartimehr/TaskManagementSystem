const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Meeting = sequelize.define('Meeting', {
  ownerId: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING, allowNull: false },
  startsAt: { type: DataTypes.DATE, allowNull: false },
  durationMinutes: { type: DataTypes.INTEGER, allowNull: false },
  link: { type: DataTypes.STRING(500), allowNull: false },
});

const Attendance = sequelize.define('Attendance', {
  userId: { type: DataTypes.INTEGER, allowNull: false },
  joinedAt: { type: DataTypes.DATE },
});

Meeting.hasMany(Attendance, { as: 'attendees', foreignKey: 'meetingId', onDelete: 'CASCADE' });
Attendance.belongsTo(Meeting, { foreignKey: 'meetingId' });

module.exports = { Meeting, Attendance };
