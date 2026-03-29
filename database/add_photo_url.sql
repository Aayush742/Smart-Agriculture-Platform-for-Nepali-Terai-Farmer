-- Add photo_url column to farmer_profiles table
-- Run this if the column doesn't exist yet

ALTER TABLE farmer_profiles 
ADD COLUMN IF NOT EXISTS photo_url TEXT;

