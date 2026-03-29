-- Create missing disease_cases table with expert workflow enhancements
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
    resolved_at TIMESTAMP WITH TIME ZONE,
    
    -- Enhancement fields for Expert Audit Task
    image_url TEXT,
    is_expert_verified BOOLEAN DEFAULT FALSE,
    expert_diagnosis JSONB,
    treatment_plan TEXT,
    prevention_advice TEXT
);

-- Index for location-based outbreak tracking and status management
CREATE INDEX IF NOT EXISTS idx_disease_cases_officer_status ON disease_cases(assigned_officer_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_disease_cases_location_crop ON disease_cases(crop_id, created_at DESC);
