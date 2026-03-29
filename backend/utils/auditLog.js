const db = require('../config/db');

/**
 * Best-effort security audit row (never throws to caller).
 * @param {object} opts
 * @param {number|null} opts.userId
 * @param {string} opts.action
 * @param {object} [opts.details]
 * @param {string|null} [opts.ip]
 */
async function writeAuditLog({ userId, action, details = null, ip = null }) {
  try {
    await db.query(
      `INSERT INTO audit_logs (user_id, action, details, ip_address)
       VALUES ($1, $2, $3::jsonb, $4)`,
      [userId, action, details ? JSON.stringify(details) : null, ip]
    );
  } catch (e) {
    console.error('[auditLog]', e.message);
  }
}

module.exports = { writeAuditLog };
