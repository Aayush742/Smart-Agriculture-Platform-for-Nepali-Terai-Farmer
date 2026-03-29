const express = require('express');
require('dotenv').config();
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const { errorHandler } = require('./middleware/errorMiddleware');
const performanceLogger = require('./middleware/performanceLogger');
const statusRoutes = require('./routes/statusRoutes');
const authRoutes = require('./routes/authRoutes');
const farmerRoutes = require('./routes/farmerRoutes');
const weatherRoutes = require('./routes/weatherRoutes');
const irrigationRoutes = require('./routes/irrigationRoutes');
const diseaseRoutes = require('./routes/diseaseRoutes');
const marketRoutes = require('./routes/marketRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const expertRoutes = require('./routes/expertRoutes');
const adminRoutes = require('./routes/adminRoutes');
const profileRoutes = require('./routes/profileRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const { initMarketCron } = require('./jobs/marketCron');
const { ensurePlatformAdminTables } = require('./services/platformAdminTables');

// Environment variables loaded at the top

const isPlaceholder = (value, placeholders) => {
  if (!value) return true;
  const trimmed = String(value).trim();
  if (trimmed === '') return true;
  return placeholders.includes(trimmed);
};

const validateProductionEnv = () => {
  if (process.env.NODE_ENV !== 'production') return;

  const missing = [];

  if (!process.env.DATABASE_URL) missing.push('DATABASE_URL');
  if (!process.env.JWT_SECRET) missing.push('JWT_SECRET');

  if (isPlaceholder(process.env.COMMODITY_API_KEY, ['your_api_key_here'])) {
    missing.push('COMMODITY_API_KEY');
  }

  if ((process.env.SMS_PROVIDER || 'sparrow').toLowerCase() === 'sparrow') {
    if (!process.env.SPARROW_TOKEN) missing.push('SPARROW_TOKEN');
    if (!process.env.SPARROW_FROM) missing.push('SPARROW_FROM');
  }

  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }
};

validateProductionEnv();

ensurePlatformAdminTables().catch((err) => console.error('[Startup] platform tables:', err.message));

// Initialize Cron Jobs
initMarketCron();

const app = express();
const PORT = process.env.PORT || 5000;

// Security Middleware
app.use(helmet()); // Sets various security-related HTTP headers

// Global Rate Limiting
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 100 : 5000, // Much higher limit in development
  message: { message: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', globalLimiter);

// Stricter Rate Limiting for Authentication (Brute-force protection)
// More lenient in development mode for easier testing
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: process.env.NODE_ENV === 'production' ? 10 : 1000, // Much higher limit in development
  message: { message: 'Too many login attempts, please try again after an hour' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(cors());
app.use(compression());
app.use(performanceLogger);
app.use(express.json({ limit: '5mb' })); // Increased limit for photo uploads (base64)
app.use(express.urlencoded({ extended: false, limit: '5mb' }));
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api', statusRoutes);
app.use('/api/auth', authLimiter, authRoutes); // Apply strict limiter to auth
app.use('/api', farmerRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/irrigation', irrigationRoutes);
app.use('/api/disease', diseaseRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/expert', expertRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/announcements', announcementRoutes);

// Health Check Root
app.get('/', (req, res) => {
  res.send('Smart Agriculture Platform API is running efficiently...');
});

// Error Handling Middleware (Must be after routes)
app.use(errorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  console.log('--- Disease Detection System Ready (Gemini API) ---');
});

// Clean up on exit
process.on('SIGINT', () => {
  process.exit(0);
});
process.on('SIGTERM', () => {
  process.exit(0);
});
