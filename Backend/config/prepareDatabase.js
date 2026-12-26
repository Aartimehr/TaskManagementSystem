const sequelize = require('./db');
const Task = require('../models/Task');

// Creates missing tables, then adds columns introduced after a table was first created.
module.exports = async function prepareDatabase() {
  await sequelize.sync();
  const queryInterface = sequelize.getQueryInterface();
  const table = Task.getTableName();
  const existing = await queryInterface.describeTable(table);
  for (const column of ['scheduledTime', 'priority']) {
    if (!existing[column]) {
      await queryInterface.addColumn(table, column, Task.getAttributes()[column]);
    }
  }
};
