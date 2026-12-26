const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// A person on someone's team. userId stays empty until they accept the invite.
module.exports = sequelize.define('TeamMember', {
  ownerId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER },
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false },
  inviteHash: { type: DataTypes.STRING(64) },
  inviteExpires: { type: DataTypes.DATE },
}, { indexes: [{ unique: true, fields: ['ownerId', 'email'] }] });
