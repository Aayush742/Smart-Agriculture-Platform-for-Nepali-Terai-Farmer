-- Enhancement: Add product details to market_prices table
-- Run this SQL to add image URL, description, and quantity fields

ALTER TABLE market_prices ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE market_prices ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE market_prices ADD COLUMN IF NOT EXISTS quantity_available DECIMAL(10, 2);

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_market_prices_image_url ON market_prices(image_url) WHERE image_url IS NOT NULL;

