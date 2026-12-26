const TimeEntry = require('../models/TimeEntry');

// Ends every running timer that matches, e.g. { userId } or { taskId }.
exports.stopTimers = (where) => TimeEntry.update({ endedAt: new Date() }, { where: { ...where, endedAt: null } });

exports.seconds = (entries) =>
  Math.round(entries.reduce((total, e) => total + ((e.endedAt || new Date()) - e.startedAt), 0) / 1000);
