-- Create missing extension_officers and admins tables for RBAC and assignments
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

-- Seed existing extension officers from users table if not already in extension_officers
INSERT INTO extension_officers (user_id)
SELECT id FROM users 
WHERE role = 'extension_officer' 
ON CONFLICT (user_id) DO NOTHING;

-- Seed existing admins from users table if not already in admins
INSERT INTO admins (user_id)
SELECT id FROM users 
WHERE role = 'admin' 
ON CONFLICT (user_id) DO NOTHING;
