-- Dedupe keys for notification backfill and live events
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS source_ref VARCHAR(220);
