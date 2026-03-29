-- Comprehensive Database Schema for Smart Agriculture Platform

-- 1. Users Table (Core Auth)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(30) CHECK (role IN ('farmer', 'extension_officer', 'admin')) DEFAULT 'farmer',
    -- Auth / lifecycle fields (used for token invalidation + soft disable)
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    token_version INTEGER NOT NULL DEFAULT 0,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. FarmerProfile Table (One-to-One with Users)
CREATE TABLE farmer_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    citizenship_number VARCHAR(50) UNIQUE,
    location_details JSONB, -- Village, Municipality, District
    crop_type VARCHAR(100),
    experience_years INTEGER DEFAULT 0,
    education_level VARCHAR(50),
    language_preference VARCHAR(20) DEFAULT 'Nepali',
    UNIQUE(user_id)
);

-- 3. Crops Table (Crop Catalog)
CREATE TABLE crops (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    variety VARCHAR(100),
    optimal_ph_min DECIMAL(3, 1),
    optimal_ph_max DECIMAL(3, 1),
    growth_duration_days INTEGER,
    ideal_temperature_range VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Farms Table (Many-to-One with Users/Profiles)
CREATE TABLE farms (
    id SERIAL PRIMARY KEY,
    farmer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    location_name VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    area_size_sqm DECIMAL(15, 2),
    soil_type VARCHAR(50),
    irrigation_source VARCHAR(100),
    current_crop_id INTEGER REFERENCES crops(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. WeatherData Table (Historical and Logs)
CREATE TABLE weather_data (
    id SERIAL PRIMARY KEY,
    location_id INTEGER, 
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    temperature DECIMAL(5, 2),
    humidity DECIMAL(5, 2),
    rainfall DECIMAL(10, 2),
    wind_speed DECIMAL(10, 2),
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. IrrigationRecommendations Table (Actionable insights)
CREATE TABLE irrigation_recommendations (
    id SERIAL PRIMARY KEY,
    farm_id INTEGER REFERENCES farms(id) ON DELETE CASCADE,
    recommendation_text TEXT NOT NULL,
    suggested_time TIMESTAMP WITH TIME ZONE,
    water_amount_liters DECIMAL(10, 2),
    status VARCHAR(20) DEFAULT 'pending', -- pending, completed, skipped
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6b. Irrigation Logs (manual logs by farmer)
CREATE TABLE irrigation_logs (
    id SERIAL PRIMARY KEY,
    farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    crop_id INTEGER REFERENCES crops(id) ON DELETE SET NULL,
    logged_at DATE NOT NULL,
    method VARCHAR(30) CHECK (method IN ('drip', 'flood', 'sprinkler', 'other')) DEFAULT 'other',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. DiseaseAdvisory Table (Crop health monitoring)
CREATE TABLE disease_advisory (
    id SERIAL PRIMARY KEY,
    crop_id INTEGER REFERENCES crops(id) ON DELETE CASCADE,
    symptoms TEXT NOT NULL,
    disease_name VARCHAR(150),
    treatment_advisory TEXT,
    severity VARCHAR(20) CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7b. Disease Cases (escalated to extension officer)
CREATE TABLE disease_cases (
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

-- 8. MarketPrices Table (Real-time commodity tracking)
CREATE TABLE market_prices (
    id SERIAL PRIMARY KEY,
    commodity_name VARCHAR(100) NOT NULL,
    market_name VARCHAR(100) NOT NULL,
    price_per_kg NUMERIC NOT NULL,
    unit VARCHAR(20),
    quoted_at DATE NOT NULL,
    trend VARCHAR(10),
    image_url TEXT,
    description TEXT,
    UNIQUE(commodity_name, quoted_at)
);

-- 9. Notifications Table (System alerts)
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(30), -- 'weather', 'irrigation', 'market', 'system'
    status VARCHAR(20) DEFAULT 'unread', -- unread, read
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. Extension Officers (separate table, still tied to users)
CREATE TABLE extension_officers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    district VARCHAR(100),
    office_name VARCHAR(150),
    phone VARCHAR(15),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. Admins (separate table, still tied to users)
CREATE TABLE admins (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. Feedback (farmer feedback / app feedback)
CREATE TABLE feedback (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    category VARCHAR(50) DEFAULT 'general',
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. Refresh tokens (server-side logout / refresh lifecycle)
CREATE TABLE refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 14. Notification preferences (per-type toggle)
CREATE TABLE user_notification_preferences (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    weather_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    irrigation_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    disease_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    market_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    sms_critical_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance optimization
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_farms_farmer_id ON farms(farmer_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_disease_crop_id ON disease_advisory(crop_id);
CREATE INDEX idx_market_prices_commodity_name ON market_prices(commodity_name);
CREATE INDEX idx_weather_recorded_at ON weather_data(recorded_at);

-- Location query optimization (lat/lon bounding-box lookups)
CREATE INDEX idx_farms_lat_lon ON farms(latitude, longitude);
CREATE INDEX idx_weather_lat_lon_recorded ON weather_data(latitude, longitude, recorded_at DESC);

-- Filtering optimization
CREATE INDEX idx_farmer_profiles_crop_type ON farmer_profiles(crop_type);
CREATE INDEX idx_farms_soil_type ON farms(soil_type);

CREATE INDEX idx_irrigation_logs_farmer_date ON irrigation_logs(farmer_id, logged_at DESC);
CREATE INDEX idx_disease_cases_officer_status ON disease_cases(assigned_officer_id, status, created_at DESC);
