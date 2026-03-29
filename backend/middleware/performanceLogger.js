const apiLogBuffer = require('../services/apiLogBuffer');

module.exports = function performanceLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const end = process.hrtime.bigint();
    const ms = Number(end - start) / 1e6;
    const status = res.statusCode;
    const method = req.method;
    const path = req.originalUrl || req.url;

    // High-signal one-line log for API latency
    // eslint-disable-next-line no-console
    console.log(`[PERF] ${method} ${path} ${status} ${ms.toFixed(1)}ms`);

    if (path.startsWith('/api')) {
      const shortPath = path.length > 220 ? `${path.slice(0, 217)}...` : path;
      apiLogBuffer.push({ method, path: shortPath, status, ms: Math.round(ms * 10) / 10 });
    }
  });

  next();
};

