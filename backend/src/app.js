const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const authRoutes = require('./routes/authRoutes');
const documentRoutes = require('./routes/documentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const errorHandler = require('./middleware/error');
const { apiLimiter } = require('./middleware/rateLimiter');

const app = express();

// Set security headers
// Configure Helmet to allow cross-origin resource sharing and image previews
app.use(helmet({
  crossOriginResourcePolicy: false
}));

// Enable CORS
app.use(cors());

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Apply rate limiter to all API endpoints
app.use('/api', apiLimiter);

// Serve uploads static folder for file previewing (reading from /tmp on Vercel)
const isVercel = !!process.env.VERCEL;
const uploadsDir = isVercel ? '/tmp' : path.join(__dirname, '../uploads');

app.use('/uploads', express.static(uploadsDir));
app.use('/api/uploads', express.static(uploadsDir));

// Mount routers (supporting both local /api prefix and Vercel stripped prefixes)
app.use('/api/auth', authRoutes);
app.use('/auth', authRoutes);

app.use('/api/documents', documentRoutes);
app.use('/documents', documentRoutes);

app.use('/api/dashboard', dashboardRoutes);
app.use('/dashboard', dashboardRoutes);

// Base route check
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Workflow Automation System API is active.' });
});

// Error handling middleware
app.use(errorHandler);

module.exports = app;
