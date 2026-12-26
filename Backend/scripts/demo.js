// Runs the API against a temporary MySQL server: no database install needed.
// Everything is erased when you stop it.
const crypto = require('crypto');
const { createDB } = require('mysql-memory-server');

(async () => {
  console.log('Starting a temporary MySQL server (the first run downloads it)...');
  const db = await createDB({ dbName: 'taskmaster_demo', logLevel: 'ERROR' });
  process.env.DATABASE_URL = `mysql://${db.username}@127.0.0.1:${db.port}/${db.dbName}`;
  process.env.DB_SSL = 'false';
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');

  const port = process.env.PORT || 5000;
  require('../index').listen(port, () => console.log(`Demo API running on port ${port}`));
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
