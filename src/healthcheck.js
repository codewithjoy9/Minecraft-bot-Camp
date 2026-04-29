const http = require('http');
const logger = require('./logger');

function startHealthServer(botManager) {
  const port = process.env.PORT || 3000;

  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      const payload = JSON.stringify({
        status: 'ok',
        botActive: botManager.isActive,
        state: botManager.state,
        uptime: process.uptime()
      });
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      });
      res.end(payload);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
    }
  });

  server.listen(port, '0.0.0.0', () => {
    logger.info('Health check server listening on port ' + port + ' — GET /health');
  });

  server.on('error', (err) => {
    logger.error('Health check server error: ' + err.message);
  });

  return server;
}

module.exports = { startHealthServer };
