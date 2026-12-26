const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let database;
let server;
let baseUrl;
let sequelize;

// Uses TEST_DATABASE_URL if set (as in CI), otherwise a temporary MySQL server.
// Your development database is never touched.
before(async () => {
  let url = process.env.TEST_DATABASE_URL;
  if (!url) {
    const { createDB } = require('mysql-memory-server');
    database = await createDB({ dbName: 'taskmaster_test', logLevel: 'ERROR' });
    url = `mysql://${database.username}@127.0.0.1:${database.port}/${database.dbName}`;
  }
  Object.assign(process.env, { DATABASE_URL: url, DB_SSL: 'false', JWT_SECRET: 'test-only', AUTH_RATE_LIMIT: '100' });

  const app = require('../index');
  sequelize = require('../config/db');
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
}, { timeout: 600_000 });

after(async () => {
  server?.close();
  await sequelize?.close();
  await database?.stop();
});

async function call(method, path, { body, token } = {}) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}

async function signUp(name) {
  const user = { username: name, email: `${name}-${Date.now()}@test.dev`, password: 'secret123' };
  assert.equal((await call('POST', '/auth/register', { body: user })).status, 201);
  const login = await call('POST', '/auth/login', { body: user });
  assert.equal(login.status, 200);
  return { ...user, token: login.body.token };
}

test('rejects invalid and duplicate registrations', async () => {
  const user = await signUp('dup');
  assert.equal((await call('POST', '/auth/register', { body: user })).status, 400);
  const short = { username: 'x', email: 'x@test.dev', password: '1' };
  assert.equal((await call('POST', '/auth/register', { body: short })).status, 400);
});

test('rejects a wrong password and requests without a token', async () => {
  const user = await signUp('auth');
  const wrong = await call('POST', '/auth/login', { body: { email: user.email, password: 'nope123' } });
  assert.equal(wrong.status, 400);
  assert.equal((await call('GET', '/tasks')).status, 401);
  assert.equal((await call('GET', '/tasks', { token: 'garbage' })).status, 401);
});

test('creates, edits, completes and deletes a task', async () => {
  const { token } = await signUp('crud');
  const created = await call('POST', '/tasks', {
    token,
    body: { title: '  Write tests ', priority: 'high', scheduledTime: '2030-01-01T10:00:00.000Z' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.title, 'Write tests');
  assert.equal(created.body.priority, 'high');

  const path = `/tasks/${created.body.id}`;
  const edited = await call('PUT', path, { token, body: { title: 'Write more tests', status: 'completed' } });
  assert.equal(edited.body.title, 'Write more tests');
  assert.equal(edited.body.status, 'completed');
  assert.equal(edited.body.priority, 'high'); // untouched fields are kept

  assert.equal((await call('DELETE', path, { token })).status, 204);
  assert.deepEqual((await call('GET', '/tasks', { token })).body, []);
});

test('validates task input', async () => {
  const { token } = await signUp('valid');
  for (const body of [{}, { title: ' ' }, { title: 'a', priority: 'urgent' }, { title: 'a', scheduledTime: 'soon' }]) {
    assert.equal((await call('POST', '/tasks', { token, body })).status, 400, JSON.stringify(body));
  }
});

test("keeps each user's tasks private", async () => {
  const owner = await signUp('owner');
  const other = await signUp('other');
  const { body: task } = await call('POST', '/tasks', { token: owner.token, body: { title: 'private' } });

  assert.deepEqual((await call('GET', '/tasks', { token: other.token })).body, []);
  const update = await call('PUT', `/tasks/${task.id}`, { token: other.token, body: { title: 'hacked' } });
  assert.equal(update.status, 404);
  assert.equal((await call('DELETE', `/tasks/${task.id}`, { token: other.token })).status, 404);
});
