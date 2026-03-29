const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function upgrade() {
    const client = await pool.connect();
    try {
        console.log("Starting DB upgrade...");
        await client.query('BEGIN');

        await client.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
          id SERIAL PRIMARY KEY,
          key VARCHAR(100) UNIQUE NOT NULL,
          value TEXT NOT NULL,
          description TEXT,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

        await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
          id SERIAL PRIMARY KEY,
          user_id INT REFERENCES users(id) ON DELETE SET NULL,
          action VARCHAR(100) NOT NULL,
          details JSONB,
          ip_address VARCHAR(50),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        await client.query(`
      CREATE TABLE IF NOT EXISTS api_usage (
          id SERIAL PRIMARY KEY,
          service_name VARCHAR(50) NOT NULL,
          endpoint VARCHAR(200) NOT NULL,
          user_id INT REFERENCES users(id) ON DELETE SET NULL,
          status VARCHAR(30) NOT NULL,
          tokens_used INT DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        await client.query(`
      CREATE TABLE IF NOT EXISTS knowledge_base (
          id SERIAL PRIMARY KEY,
          title_en VARCHAR(255) NOT NULL,
          title_ne VARCHAR(255),
          content_en TEXT NOT NULL,
          content_ne TEXT,
          category VARCHAR(50) DEFAULT 'general',
          author_id INT REFERENCES users(id) ON DELETE SET NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        await client.query(`
      CREATE TABLE IF NOT EXISTS disease_scan_logs (
          id SERIAL PRIMARY KEY,
          user_id INT REFERENCES users(id) ON DELETE SET NULL,
          status VARCHAR(30) NOT NULL,
          error_code VARCHAR(80),
          message TEXT,
          model VARCHAR(120),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

        await client.query(`
      CREATE TABLE IF NOT EXISTS platform_announcements (
          id SERIAL PRIMARY KEY,
          title VARCHAR(280) NOT NULL,
          body TEXT NOT NULL,
          type VARCHAR(40) DEFAULT 'info',
          active BOOLEAN NOT NULL DEFAULT TRUE,
          notify_all BOOLEAN NOT NULL DEFAULT FALSE,
          created_by INT REFERENCES users(id) ON DELETE SET NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

        await client.query(`ALTER TABLE api_usage ALTER COLUMN endpoint TYPE VARCHAR(200)`).catch(() => {});

        // Insert new AI settings
        await client.query(`
      INSERT INTO system_settings (key, value, description)
      VALUES 
        ('ai_confidence_threshold', '0.70', 'Minimum confidence score (0-1) for AI disease prediction to be accepted automatically.'),
        ('ai_system_prompt', 'Analyze the plant leaf image and identify the disease. Provide step-by-step treatment and prevention.', 'System prompt override for the Gemini Vision API.'),
        ('market_cron_last_run', '', 'ISO timestamp of last market price cron execution.'),
        ('market_cron_last_status', '', 'ok or error summary from last cron run.'),
        ('last_db_backup_at', '', 'ISO timestamp — set manually or by your backup job.'),
        ('last_db_backup_status', 'unknown', 'ok | failed | unknown — maintained externally.')
      ON CONFLICT (key) DO UPDATE SET description = EXCLUDED.description;
    `);

        await client.query('COMMIT');
        console.log("Database upgrade successful.");
    } catch (err) {
        await client.query('ROLLBACK');
        console.error("Error upgrading database:", err);
    } finally {
        client.release();
        pool.end();
    }
}

upgrade();
