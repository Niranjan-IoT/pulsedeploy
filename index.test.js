const request = require('supertest');
const app = require('./index');

test('GET / returns welcome message', async () => {
  const res = await request(app).get('/');
  expect(res.statusCode).toBe(200);
  expect(res.text).toBe('Welcome to PulseDeploy');
});

test('GET /health returns UP status', async () => {
  const res = await request(app).get('/health');
  expect(res.statusCode).toBe(200);
  expect(res.body.status).toBe('UP');
});

test('GET /health returns 500 when FORCE_UNHEALTHY is true', async () => {
  process.env.FORCE_UNHEALTHY = 'true';
  const res = await request(app).get('/health');
  delete process.env.FORCE_UNHEALTHY;
  expect(res.statusCode).toBe(500);
  expect(res.body.status).toBe('DOWN');
});

test('GET /version returns version number', async () => {
  const res = await request(app).get('/version');
  expect(res.statusCode).toBe(200);
  expect(res.body.version).toBe('4.0.0');
});

test('GET /metrics exposes request counters', async () => {
  await request(app).get('/health');
  const res = await request(app).get('/metrics');
  expect(res.statusCode).toBe(200);
  expect(res.text).toContain('http_requests_total');
  expect(res.text).toContain('http_request_duration_seconds');
});
