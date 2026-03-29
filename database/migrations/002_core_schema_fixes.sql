-- Migration: Core schema fixes + missing tables + indexes
-- Date: 2026-03-26
--
-- Covers:
-- - notifications timestamp mismatch (sent_at vs created_at)
-- - crops/admin insert mismatch handled at app layer (schema remains optimal_ph_min/max)
-- - add feedback/admins/extension_officers tables
-- - add refresh_tokens + notification preferences
-- - add composite indexes for lat/lon + crop_type/soil_type
-- - add user lifecycle fields (is_active, token_version, last_login_at)
--
-- NOTE: This migration is written to be safe to run multiple times.

BEGIN;

-- 1) Users lifecycle fields
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;

-- 2) Farmer profile crop_type
ALTER TABLE farmer_profiles ADD COLUMN IF NOT EXISTS crop_type VARCHAR(100);

-- 3) Notifications timestamp alignment
-- If existing DB has sent_at but not created_at, rename it.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='notifications' AND column_name='sent_at'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='notifications' AND column_name='created_at'
  ) THEN
    ALTER TABLE notifications RENAME COLUMN sent_at TO created_at;
  END IF;
END $$;

-- 4) Market prices column alignment (if old schema exists)
-- Rename legacy columns to match app expectations, if needed.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='market_prices' AND column_name='commodity')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='market_prices' AND column_name='commodity_name') THEN
    ALTER TABLE market_prices RENAME COLUMN commodity TO commodity_name;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='market_prices' AND column_name='price')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='market_prices' AND column_name='price_per_kg') THEN
    ALTER TABLE market_prices RENAME COLUMN price TO price_per_kg;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='market_prices' AND column_name='date')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='market_prices' AND column_name='quoted_at') THEN
    ALTER TABLE market_prices RENAME COLUMN date TO quoted_at;
  END IF;
END $$;

ALTER TABLE market_prices ADD COLUMN IF NOT EXISTS trend VARCHAR(10);
ALTER TABLE market_prices ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE market_prices ADD COLUMN IF NOT EXISTS description TEXT;

-- Ensure correct unique constraint (best-effort)
ALTER TABLE market_prices
  DROP CONSTRAINT IF EXISTS market_prices_commodity_date_key;
ALTER TABLE market_prices
  DROP CONSTRAINT IF EXISTS market_prices_commodity_quoted_at_key;
ALTER TABLE market_prices
  ADD CONSTRAINT market_prices_commodity_quoted_at_key UNIQUE (commodity_name, quoted_at);

-- 5) Missing tables requested
CREATE TABLE IF NOT EXISTS extension_officers (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  district VARCHAR(100),
  office_name VARCHAR(150),
  phone VARCHAR(15),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS feedback (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  category VARCHAR(50) DEFAULT 'general',
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6) Token lifecycle (refresh tokens)
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  revoked_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7) Notification preferences
CREATE TABLE IF NOT EXISTS user_notification_preferences (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weather_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  irrigation_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  disease_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  market_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sms_critical_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8) Indexes requested
CREATE INDEX IF NOT EXISTS idx_farms_lat_lon ON farms(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_weather_lat_lon_recorded ON weather_data(latitude, longitude, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_crop_type ON farmer_profiles(crop_type);
CREATE INDEX IF NOT EXISTS idx_farms_soil_type ON farms(soil_type);

COMMIT;

