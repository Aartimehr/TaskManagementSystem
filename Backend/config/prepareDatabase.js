const sequelize = require('./db');
const Task = require('../models/Task');
require('../models/TeamMember');
require('../models/TimeEntry');
require('../models/Meeting');
require('../models/Huddle');

// Creates missing tables, then adds columns introduced after the Tasks table was first created.
module.exports = async function prepareDatabase() {
  await sequelize.sync();
  const queryInterface = sequelize.getQueryInterface();
  const table = Task.getTableName();
  const existing = await queryInterface.describeTable(table);
  for (const column of ['scheduledTime', 'priority', 'assigneeId']) {
    if (!existing[column]) {
      await queryInterface.addColumn(table, column, Task.getAttributes()[column]);
    }
  }
};
