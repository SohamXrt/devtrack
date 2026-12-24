const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Load root and server environment files so TEST_MONGO_URI can be configured locally.
// Explicit shell/CI environment variables take precedence over .env values.
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';
process.env.CLIENT_URL = 'http://localhost:5173';

const app = require('../app');
let mongo;
let token;
let secondUserToken;
let projectId;

before(async () => {
  if (process.env.TEST_MONGO_URI) {
    const databaseName = new URL(process.env.TEST_MONGO_URI).pathname.replace(/^\/+/, '');
    if (!/(test|ci)/i.test(databaseName)) {
      throw new Error(
        `Refusing to clear database "${databaseName}". TEST_MONGO_URI must point to a dedicated test/CI database.`,
      );
    }
    await mongoose.connect(process.env.TEST_MONGO_URI);
  } else {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
  }
  await mongoose.connection.dropDatabase();
});

after(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('health endpoint returns a successful status', async () => {
  const response = await request(app).get('/api/health').expect(200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.message, 'DevTrack API is running');
});

test('registration validates input and returns a token', async () => {
  const invalid = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '123' }).expect(400);
  assert.equal(invalid.body.success, false);

  const response = await request(app).post('/api/auth/register').send({
    name: 'Soham Chavan', email: 'soham@example.com', password: 'strong-pass-123',
  }).expect(201);
  assert.ok(response.body.data.token);
  assert.equal(response.body.data.user.email, 'soham@example.com');
  assert.equal(response.body.data.user.password, undefined);
  token = response.body.data.token;
});

test('duplicate registration is rejected', async () => {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Soham', email: 'soham@example.com', password: 'strong-pass-123',
  }).expect(409);
  assert.match(response.body.message, /already exists/i);
});

test('login rejects incorrect credentials and accepts correct credentials', async () => {
  await request(app).post('/api/auth/login').send({ email: 'soham@example.com', password: 'wrong-password' }).expect(401);
  const response = await request(app).post('/api/auth/login').send({
    email: 'soham@example.com', password: 'strong-pass-123',
  }).expect(200);
  assert.ok(response.body.data.token);
});

test('protected routes reject missing tokens and /me returns the current user', async () => {
  await request(app).get('/api/projects').expect(401);
  const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
  assert.equal(response.body.data.user.email, 'soham@example.com');
});

test('GitHub integration routes require a DevTrack session and expose only connection status', async () => {
  await request(app).get('/api/github/status').expect(401);
  await request(app).get('/api/github/connect').expect(401);
  await request(app).get('/api/github/repositories').expect(401);
  const response = await request(app).get('/api/github/status')
    .set('Authorization', `Bearer ${token}`).expect(200);
  assert.equal(response.body.data.connected, false);
  assert.equal(response.body.data.account, null);
});

test('project CRUD is scoped to the authenticated owner', async () => {
  const created = await request(app).post('/api/projects').set('Authorization', `Bearer ${token}`).send({
    name: 'Client Website', description: 'Build a responsive client website', color: 'blue',
  }).expect(201);
  projectId = created.body.data._id;
  assert.equal(created.body.data.name, 'Client Website');

  const listed = await request(app).get('/api/projects').set('Authorization', `Bearer ${token}`).expect(200);
  assert.equal(listed.body.data.length, 1);

  await request(app).patch(`/api/projects/${projectId}`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' }).expect(200);
  await request(app).patch(`/api/projects/${projectId}`).set('Authorization', `Bearer ${token}`).send({ name: '' }).expect(400);

  const other = await request(app).post('/api/auth/register').send({
    name: 'Other User', email: 'other@example.com', password: 'another-pass-123',
  }).expect(201);
  secondUserToken = other.body.data.token;
  await request(app).get(`/api/projects/${projectId}`).set('Authorization', `Bearer ${secondUserToken}`).expect(404);

  await request(app).patch(`/api/projects/${projectId}`).set('Authorization', `Bearer ${token}`).send({ status: 'active' }).expect(200);
});

test('task creation, validation, status updates, filtering and deletion work', async () => {
  const invalid = await request(app).post('/api/tasks').set('Authorization', `Bearer ${token}`).send({
    title: 'Blocked task', status: 'blocked', project: projectId,
  }).expect(400);
  assert.equal(invalid.body.success, false);

  const created = await request(app).post('/api/tasks').set('Authorization', `Bearer ${token}`).send({
    title: 'Implement landing page', description: 'Create hero and feature sections',
    priority: 'high', status: 'todo', project: projectId,
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString(), tags: ['frontend', 'react'],
  }).expect(201);
  const taskId = created.body.data._id;
  const otherUsersTasks = await request(app).get(`/api/tasks?project=${projectId}`).set('Authorization', `Bearer ${secondUserToken}`).expect(200);
  assert.equal(otherUsersTasks.body.data.length, 0);
  await request(app).patch(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${secondUserToken}`).send({ title: 'Hijack attempt' }).expect(404);

  await request(app).patch(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${token}`).send({ status: 'blocked' }).expect(400);
  await request(app).patch(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${token}`).send({
    status: 'blocked', blockedReason: 'Waiting for approved design assets',
  }).expect(200);

  const filtered = await request(app).get('/api/tasks?status=blocked&search=landing').set('Authorization', `Bearer ${token}`).expect(200);
  assert.equal(filtered.body.data.length, 1);
  assert.equal(filtered.body.data[0].status, 'blocked');

  await request(app).get('/api/dashboard').set('Authorization', `Bearer ${token}`).expect(200);
  await request(app).delete(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${token}`).expect(200);
  await request(app).delete(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${token}`).expect(404);
});

test('project deletion also removes its tasks', async () => {
  const second = await request(app).post('/api/tasks').set('Authorization', `Bearer ${token}`).send({
    title: 'Write README', project: projectId, priority: 'low',
  }).expect(201);
  assert.ok(second.body.data._id);
  await request(app).delete(`/api/projects/${projectId}`).set('Authorization', `Bearer ${token}`).expect(200);
  const tasks = await request(app).get('/api/tasks').set('Authorization', `Bearer ${token}`).expect(200);
  assert.equal(tasks.body.data.length, 0);
});
