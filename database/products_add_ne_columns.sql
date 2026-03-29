-- Bilingual product labels for shop (Nepali + English fallback)
ALTER TABLE products ADD COLUMN IF NOT EXISTS name_ne VARCHAR(512);
ALTER TABLE products ADD COLUMN IF NOT EXISTS description_ne TEXT;
