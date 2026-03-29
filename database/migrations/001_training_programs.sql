-- Training Programs (Parent Class) and Batches (Subclasses)
-- Parent has power to create subclasses with labels A, B, C or custom names

-- 10. Training Programs (Parent)
CREATE TABLE IF NOT EXISTS training_programs (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'workshop', -- workshop, training, class
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    start_date DATE,
    end_date DATE,
    start_time TIME,
    end_time TIME,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. Training Batches (Subclasses - A, B, or custom names)
CREATE TABLE IF NOT EXISTS training_batches (
    id SERIAL PRIMARY KEY,
    program_id INTEGER NOT NULL REFERENCES training_programs(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL, -- "A", "B", "Morning Batch", "Janakpur Group", etc.
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_training_programs_created_by ON training_programs(created_by);
CREATE INDEX idx_training_batches_program_id ON training_batches(program_id);
