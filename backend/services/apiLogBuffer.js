/** In-memory ring buffer of recent API responses (resets on process restart). */
const MAX = 500;
const buffer = [];

function push(entry) {
  buffer.push({
    t: new Date().toISOString(),
    method: entry.method,
    path: entry.path,
    status: entry.status,
    ms: entry.ms,
  });
  while (buffer.length > MAX) buffer.shift();
}

function getRecent(limit = 200) {
  const n = Math.min(Math.max(1, limit), MAX);
  return buffer.slice(-n).reverse();
}

module.exports = { push, getRecent, MAX };
