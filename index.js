const express = require('express');
const client = require('prom-client');
const app = express();
const PORT = process.env.PORT || 3000;

client.collectDefaultMetrics();

const httpRequests = new client.Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

const httpDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
});

app.use((req, res, next) => {
  const end = httpDuration.startTimer();
  res.on('finish', () => {
    const route = req.route ? req.route.path : 'unmatched';
    const labels = { method: req.method, route, status_code: res.statusCode };
    httpRequests.inc(labels);
    end(labels);
  });
  next();
});

app.get('/', (req, res) => {
  res.send('Welcome to PulseDeploy');
});

app.get('/health', (req, res) => {
  if (process.env.FORCE_UNHEALTHY === 'true') {
    return res.status(500).json({ status: 'DOWN' });
  }
  res.json({ status: 'UP' });
});

app.get('/version', (req, res) => {
  res.json({ version: '4.0.0' });
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`PulseDeploy app running on port ${PORT}`);
  });
}

module.exports = app;
