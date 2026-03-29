-- Migration: Rename market_prices columns to match controller code
-- This fixes the "Failed to load market prices" error
-- Run this migration to align database schema with application code

-- Rename columns to match what the controller expects
ALTER TABLE market_prices 
    RENAME COLUMN commodity TO commodity_name;

ALTER TABLE market_prices 
    RENAME COLUMN price TO price_per_kg;

ALTER TABLE market_prices 
    RENAME COLUMN date TO quoted_at;

-- Update the unique constraint to use the new column name
ALTER TABLE market_prices 
    DROP CONSTRAINT IF EXISTS market_prices_commodity_date_key;

ALTER TABLE market_prices 
    ADD CONSTRAINT market_prices_commodity_quoted_at_key 
    UNIQUE (commodity_name, quoted_at);

-- Add trend column if it doesn't exist (used by frontend)
ALTER TABLE market_prices 
    ADD COLUMN IF NOT EXISTS trend VARCHAR(10);

-- Update index to use new column name
DROP INDEX IF EXISTS idx_market_prices_commodity;
CREATE INDEX IF NOT EXISTS idx_market_prices_commodity_name ON market_prices(commodity_name);

-- Add index on quoted_at for better query performance
CREATE INDEX IF NOT EXISTS idx_market_prices_quoted_at ON market_prices(quoted_at DESC);

