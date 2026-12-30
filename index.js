const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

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
  res.json({ version: '3.0.0' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`PulseDeploy app running on port ${PORT}`);
  });
}

module.exports = app;
