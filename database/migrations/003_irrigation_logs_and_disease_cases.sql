-- Migration: Irrigation logs + Disease escalation cases
-- Date: 2026-03-26
-- Safe to run multiple times.

BEGIN;

CREATE TABLE IF NOT EXISTS irrigation_logs (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id INTEGER REFERENCES crops(id) ON DELETE SET NULL,
  logged_at DATE NOT NULL,
  method VARCHAR(30) CHECK (method IN ('drip', 'flood', 'sprinkler', 'other')) DEFAULT 'other',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_irrigation_logs_farmer_date ON irrigation_logs(farmer_id, logged_at DESC);

CREATE TABLE IF NOT EXISTS disease_cases (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id INTEGER REFERENCES crops(id) ON DELETE SET NULL,
  symptoms JSONB NOT NULL,
  diagnosis JSONB,
  severity VARCHAR(20) CHECK (severity IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
  status VARCHAR(20) CHECK (status IN ('open', 'resolved')) DEFAULT 'open',
  assigned_officer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolution_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_disease_cases_officer_status
  ON disease_cases(assigned_officer_id, status, created_at DESC);

COMMIT;

