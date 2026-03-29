const db = require('../config/db');

let ensured = false;

/**
 * Ensures optional admin / platform tables exist (idempotent).
 */
async function ensurePlatformAdminTables() {
  if (ensured) return;

  await db.query(`
    CREATE TABLE IF NOT EXISTS system_settings (
      id SERIAL PRIMARY KEY,
      key VARCHAR(100) UNIQUE NOT NULL,
      value TEXT NOT NULL,
      description TEXT,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE SET NULL,
      action VARCHAR(100) NOT NULL,
      details JSONB,
      ip_address VARCHAR(80),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS api_usage (
      id SERIAL PRIMARY KEY,
      service_name VARCHAR(50) NOT NULL,
      endpoint VARCHAR(200) NOT NULL,
      user_id INT REFERENCES users(id) ON DELETE SET NULL,
      status VARCHAR(30) NOT NULL,
      tokens_used INT DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS knowledge_base (
      id SERIAL PRIMARY KEY,
      title_en VARCHAR(255) NOT NULL,
      title_ne VARCHAR(255),
      content_en TEXT NOT NULL,
      content_ne TEXT,
      category VARCHAR(50) DEFAULT 'general',
      author_id INT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS disease_scan_logs (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE SET NULL,
      status VARCHAR(30) NOT NULL,
      error_code VARCHAR(80),
      message TEXT,
      model VARCHAR(120),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS platform_announcements (
      id SERIAL PRIMARY KEY,
      title VARCHAR(280) NOT NULL,
      body TEXT NOT NULL,
      type VARCHAR(40) DEFAULT 'info',
      active BOOLEAN NOT NULL DEFAULT TRUE,
      notify_all BOOLEAN NOT NULL DEFAULT FALSE,
      created_by INT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_disease_scan_logs_created ON disease_scan_logs (created_at DESC)
  `);
  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_api_usage_service_created ON api_usage (service_name, created_at DESC)
  `);
  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC)
  `);

  await db.query(`
    INSERT INTO system_settings (key, value, description) VALUES
      ('ai_confidence_threshold', '0.70', 'Minimum confidence (0-1) for auto-accepting AI disease scan output.'),
      ('ai_system_prompt', 'Analyze the plant leaf image and identify the disease. Provide step-by-step treatment and prevention.', 'Vision prompt sent to Gemini (JSON output rules are appended by the service).'),
      ('market_cron_last_run', '', 'ISO timestamp of last market price cron execution.'),
      ('market_cron_last_status', '', 'ok or error summary from last cron run.'),
      ('last_db_backup_at', '', 'ISO timestamp — set manually or by your backup job.'),
      ('last_db_backup_status', 'unknown', 'ok | failed | unknown — maintained externally.')
    ON CONFLICT (key) DO NOTHING
  `);

  ensured = true;
}

module.exports = { ensurePlatformAdminTables };
