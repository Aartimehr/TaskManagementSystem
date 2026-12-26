const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Who is in a voice huddle right now. Rows go stale when a browser stops checking in.
const HuddlePeer = sequelize.define('HuddlePeer', {
  meetingId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  peerId: { type: DataTypes.STRING(36), allowNull: false, unique: true },
  muted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  lastSeen: { type: DataTypes.DATE, allowNull: false },
});

// Connection setup messages waiting to be picked up. The audio itself never passes through the server.
const HuddleSignal = sequelize.define('HuddleSignal', {
  meetingId: { type: DataTypes.INTEGER, allowNull: false },
  fromPeer: { type: DataTypes.STRING(36), allowNull: false },
  toPeer: { type: DataTypes.STRING(36), allowNull: false },
  data: { type: DataTypes.TEXT('medium'), allowNull: false },
});

const ACTIVE_MS = 10000;

module.exports = { HuddlePeer, HuddleSignal, ACTIVE_MS };
