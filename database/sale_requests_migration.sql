-- Migration: Add Sale Requests and Update Market Prices
-- Run this SQL to add the new functionality

-- 10. Sale Requests Table (Farmer wants to sell to admin)
CREATE TABLE IF NOT EXISTS sale_requests (
    id SERIAL PRIMARY KEY,
    farmer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    commodity VARCHAR(100) NOT NULL,
    quantity DECIMAL(10, 2) NOT NULL,
    unit VARCHAR(20) DEFAULT 'kg',
    expected_price_per_unit NUMERIC NOT NULL,
    total_expected_amount NUMERIC NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    admin_notes TEXT,
    collection_address TEXT,
    lat NUMERIC(10, 6),
    lng NUMERIC(10, 6),
    farmer_phone VARCHAR(15),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CHECK (status IN ('pending', 'approved', 'collected', 'cancelled'))
);

-- Add coordinates for existing deployments
ALTER TABLE sale_requests ADD COLUMN IF NOT EXISTS lat NUMERIC(10, 6);
ALTER TABLE sale_requests ADD COLUMN IF NOT EXISTS lng NUMERIC(10, 6);

-- Update market_prices to indicate these are buying prices (admin buying from farmers)
ALTER TABLE market_prices ADD COLUMN IF NOT EXISTS price_type VARCHAR(20) DEFAULT 'buying';
ALTER TABLE market_prices ADD COLUMN IF NOT EXISTS set_by INTEGER REFERENCES users(id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_sale_requests_farmer_id ON sale_requests(farmer_id);
CREATE INDEX IF NOT EXISTS idx_sale_requests_status ON sale_requests(status);
CREATE INDEX IF NOT EXISTS idx_sale_requests_created_at ON sale_requests(created_at DESC);

-- Fix the existing index that references wrong column name
-- Note: After running market_prices_column_migration.sql, use commodity_name instead of commodity
DROP INDEX IF EXISTS idx_market_prices_commodity;
CREATE INDEX IF NOT EXISTS idx_market_prices_commodity_name ON market_prices(commodity_name);

