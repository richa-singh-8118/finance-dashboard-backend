// app.js — Express application factory
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const recordRoutes = require('./routes/record.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const { errorHandler } = require('./middlewares/error.middleware');

const app = express();

/* ─── Security & Utility Middleware ──────────────────────────────────────── */
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

/* ─── Health Check ───────────────────────────────────────────────────────── */
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Finance Dashboard API is running',
    timestamp: new Date().toISOString()
  });
});

/* ─── API Documentation ──────────────────────────────────────────────────── */
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

/* ─── API Routes ─────────────────────────────────────────────────────────── */
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/dashboard', dashboardRoutes);

/* ─── 404 Handler ────────────────────────────────────────────────────────── */
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

/* ─── Centralized Error Handler ──────────────────────────────────────────── */
app.use(errorHandler);

module.exports = app;
