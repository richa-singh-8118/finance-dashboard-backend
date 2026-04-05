# 💰 Finance Dashboard API - Final Backend Submission

This document contains the complete remaining backend components (excluding Prisma schema) required for the system.

### .env.example
`example
# .env.example — Copy this to .env and fill in your values

# ── Database ───────────────────────────────────────────────────────────────────
# SQLite (default for local dev)
DATABASE_URL="file:./dev.db"

# PostgreSQL (uncomment and fill for production)
# DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/finance_db?schema=public"

# ── Authentication ─────────────────────────────────────────────────────────────
# Generate a strong secret: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET="replace_with_a_strong_random_secret"

# ── Server ─────────────────────────────────────────────────────────────────────
PORT=3000
NODE_ENV="development"   # development | production | test

`

### server.js
`js
// server.js — Entry point, binds app to a port
require('dotenv').config();
const app = require('./src/app');
const config = require('./src/config');
const prisma = require('./src/prisma/prismaClient');

const PORT = config.PORT;

const startServer = async () => {
  try {
    // Verify database connection
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    app.listen(PORT, () => {
      console.log(`🚀 Finance Dashboard API running on http://localhost:${PORT}`);
      console.log(`📋 Environment: ${config.NODE_ENV}`);
      console.log(`📖 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

// Graceful shutdown
const shutdown = async (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

startServer();

`

### src/app.js
`js
// app.js — Express application factory
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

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

`

### src\routes\auth.routes.js
`js
// routes/auth.routes.js
const express = require('express');
const router = express.Router();
const { login } = require('../controllers/auth.controller');
const { validate, loginSchema } = require('../middlewares/validate.middleware');

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user, return JWT
 * @access  Public
 */
router.post('/login', validate(loginSchema), login);

module.exports = router;

`

### src\routes\dashboard.routes.js
`js
// routes/dashboard.routes.js
const express = require('express');
const router = express.Router();
const {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentTransactions
} = require('../controllers/dashboard.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

/**
 * Dashboard routes:
 *  - ADMIN + ANALYST can access all dashboard endpoints
 *  - VIEWER is denied (read-only on records, not dashboards)
 */
const dashboardAccess = [authenticate, authorize(['ADMIN', 'ANALYST'])];

// @route   GET /api/dashboard/summary
// @desc    Total income, expense, net balance
router.get('/summary', ...dashboardAccess, getSummary);

// @route   GET /api/dashboard/category
// @desc    Category-wise totals grouped by type
router.get('/category', ...dashboardAccess, getCategoryBreakdown);

// @route   GET /api/dashboard/trends
// @desc    Monthly income & expense trends
router.get('/trends', ...dashboardAccess, getMonthlyTrends);

// @route   GET /api/dashboard/recent
// @desc    Recent transactions (supports ?limit=N)
router.get('/recent', ...dashboardAccess, getRecentTransactions);

module.exports = router;

`

### src\routes\record.routes.js
`js
// routes/record.routes.js
const express = require('express');
const router = express.Router();
const { createRecord, getAllRecords, updateRecord, deleteRecord } = require('../controllers/record.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { validate, createRecordSchema, updateRecordSchema } = require('../middlewares/validate.middleware');

/**
 * All record routes require authentication.
 *
 * RBAC:
 *  - Create / Update / Delete → ADMIN only
 *  - Read (GET)               → All roles (ADMIN, ANALYST, VIEWER)
 */

// @route   POST /api/records
// @access  ADMIN
router.post('/', authenticate, authorize(['ADMIN']), validate(createRecordSchema), createRecord);

// @route   GET /api/records
// @desc    Supports ?type=INCOME&category=rent&startDate=&endDate=&page=1&limit=10
// @access  ADMIN, ANALYST, VIEWER
router.get('/', authenticate, authorize(['ADMIN', 'ANALYST', 'VIEWER']), getAllRecords);

// @route   PATCH /api/records/:id
// @access  ADMIN
router.patch('/:id', authenticate, authorize(['ADMIN']), validate(updateRecordSchema), updateRecord);

// @route   DELETE /api/records/:id
// @access  ADMIN
router.delete('/:id', authenticate, authorize(['ADMIN']), deleteRecord);

module.exports = router;

`

### src\routes\user.routes.js
`js
// routes/user.routes.js
const express = require('express');
const router = express.Router();
const { createUser, getAllUsers, getUserById, updateUser } = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { validate, createUserSchema, updateUserSchema } = require('../middlewares/validate.middleware');

/**
 * All user routes require authentication.
 * All user management routes are restricted to ADMIN only.
 */

// @route   POST /api/users
// @desc    Create a new user
// @access  ADMIN
router.post('/', authenticate, authorize(['ADMIN']), validate(createUserSchema), createUser);

// @route   GET /api/users
// @desc    Get all users (paginated)
// @access  ADMIN
router.get('/', authenticate, authorize(['ADMIN']), getAllUsers);

// @route   GET /api/users/:id
// @desc    Get single user by ID
// @access  ADMIN
router.get('/:id', authenticate, authorize(['ADMIN']), getUserById);

// @route   PATCH /api/users/:id
// @desc    Update user role or status
// @access  ADMIN
router.patch('/:id', authenticate, authorize(['ADMIN']), validate(updateUserSchema), updateUser);

module.exports = router;

`

### src\controllers\auth.controller.js
`js
// controllers/auth.controller.js
const { loginUser } = require('../services/auth.service');

const login = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

module.exports = { login };

`

### src\controllers\dashboard.controller.js
`js
// controllers/dashboard.controller.js
const dashboardService = require('../services/dashboard.service');

const getSummary = async (req, res, next) => {
  try {
    const data = await dashboardService.getSummary();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getCategoryBreakdown = async (req, res, next) => {
  try {
    const data = await dashboardService.getCategoryBreakdown();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getMonthlyTrends = async (req, res, next) => {
  try {
    const data = await dashboardService.getMonthlyTrends();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getRecentTransactions = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const data = await dashboardService.getRecentTransactions(limit);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSummary, getCategoryBreakdown, getMonthlyTrends, getRecentTransactions };

`

### src\controllers\record.controller.js
`js
// controllers/record.controller.js
const recordService = require('../services/record.service');

const createRecord = async (req, res, next) => {
  try {
    const record = await recordService.createRecord(req.body, req.user.id);
    return res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};

const getAllRecords = async (req, res, next) => {
  try {
    const { type, category, startDate, endDate } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const result = await recordService.getAllRecords({ type, category, startDate, endDate, page, limit });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

const updateRecord = async (req, res, next) => {
  try {
    const updated = await recordService.updateRecord(req.params.id, req.body);
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

const deleteRecord = async (req, res, next) => {
  try {
    const result = await recordService.deleteRecord(req.params.id);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

module.exports = { createRecord, getAllRecords, updateRecord, deleteRecord };

`

### src\controllers\user.controller.js
`js
// controllers/user.controller.js
const userService = require('../services/user.service');

const createUser = async (req, res, next) => {
  try {
    const user = await userService.createUser(req.body);
    return res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const result = await userService.getAllUsers({ page, limit });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id);
    return res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const updated = await userService.updateUser(req.params.id, req.body);
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

module.exports = { createUser, getAllUsers, getUserById, updateUser };

`

### src\services\auth.service.js
`js
// services/auth.service.js
const prisma = require('../prisma/prismaClient');
const { hashPassword, comparePassword, generateToken } = require('../utils/auth');
const { AppError } = require('../middlewares/error.middleware');

/**
 * Register a new user (Admin-only action, called from user service).
 * Separated here to keep auth concerns in one place.
 */
const registerUser = async ({ name, email, password, role = 'VIEWER' }) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError('Email already in use', 409);

  const hashed = await hashPassword(password);
  const user = await prisma.user.create({
    data: { name, email, password: hashed, role },
    select: { id: true, name: true, email: true, role: true, status: true, createdAt: true }
  });

  return user;
};

/**
 * Validate credentials and return a signed JWT.
 */
const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new AppError('Invalid credentials', 401);

  if (user.status !== 'ACTIVE') throw new AppError('Account is inactive', 403);

  const valid = await comparePassword(password, user.password);
  if (!valid) throw new AppError('Invalid credentials', 401);

  const token = generateToken({ userId: user.id, email: user.email, role: user.role });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status
    }
  };
};

module.exports = { registerUser, loginUser };

`

### src\services\dashboard.service.js
`js
// services/dashboard.service.js
const prisma = require('../prisma/prismaClient');

/**
 * GET /dashboard/summary
 * Returns total income, total expense, and net balance.
 * Uses raw aggregation queries — no in-memory loops.
 */
const getSummary = async () => {
  const [incomeResult, expenseResult] = await Promise.all([
    prisma.record.aggregate({
      _sum: { amount: true },
      where: { type: 'INCOME' }
    }),
    prisma.record.aggregate({
      _sum: { amount: true },
      where: { type: 'EXPENSE' }
    })
  ]);

  const totalIncome = incomeResult._sum.amount || 0;
  const totalExpense = expenseResult._sum.amount || 0;

  return {
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense
  };
};

/**
 * GET /dashboard/category
 * Returns total amounts grouped by category and type.
 */
const getCategoryBreakdown = async () => {
  const result = await prisma.record.groupBy({
    by: ['category', 'type'],
    _sum: { amount: true },
    _count: { id: true },
    orderBy: { _sum: { amount: 'desc' } }
  });

  return result.map((row) => ({
    category: row.category,
    type: row.type,
    total: row._sum.amount || 0,
    count: row._count.id
  }));
};

/**
 * GET /dashboard/trends
 * Returns monthly totals for INCOME and EXPENSE.
 * Uses raw SQL via prisma.$queryRaw for GROUP BY month.
 */
const getMonthlyTrends = async () => {
  const rows = await prisma.$queryRaw`
    SELECT
      strftime('%Y-%m', date) AS month,
      type,
      SUM(amount)             AS total,
      COUNT(id)               AS count
    FROM "Record"
    GROUP BY month, type
    ORDER BY month ASC
  `;

  return rows.map((row) => ({
    month: row.month,
    type: row.type,
    total: Number(row.total) || 0,
    count: Number(row.count) || 0
  }));
};

/**
 * GET /dashboard/recent
 * Returns the 10 most recent transactions.
 */
const getRecentTransactions = async (limit = 10) => {
  return prisma.record.findMany({
    take: limit,
    orderBy: { date: 'desc' },
    include: { user: { select: { id: true, name: true, email: true } } }
  });
};

module.exports = { getSummary, getCategoryBreakdown, getMonthlyTrends, getRecentTransactions };

`

### src\services\record.service.js
`js
// services/record.service.js
const prisma = require('../prisma/prismaClient');
const { AppError } = require('../middlewares/error.middleware');

/**
 * Build a Prisma `where` filter from query params.
 */
const buildFilter = ({ type, category, startDate, endDate }) => {
  const where = {};

  if (type) {
    if (!['INCOME', 'EXPENSE'].includes(type)) throw new AppError('Invalid type filter', 400);
    where.type = type;
  }

  if (category) where.category = { contains: category };

  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate);
    if (endDate) where.date.lte = new Date(endDate);
  }

  return where;
};

/**
 * Create a new financial record.
 */
const createRecord = async ({ amount, type, category, date, notes }, userId) => {
  return prisma.record.create({
    data: {
      amount,
      type,
      category,
      date: date ? new Date(date) : new Date(),
      notes,
      createdBy: userId
    },
    include: { user: { select: { id: true, name: true, email: true } } }
  });
};

/**
 * Fetch all records with filtering + pagination.
 */
const getAllRecords = async ({ type, category, startDate, endDate, page = 1, limit = 10 }) => {
  const where = buildFilter({ type, category, startDate, endDate });
  const skip = (page - 1) * limit;

  const [total, records] = await Promise.all([
    prisma.record.count({ where }),
    prisma.record.findMany({
      where,
      skip,
      take: limit,
      orderBy: { date: 'desc' },
      include: { user: { select: { id: true, name: true, email: true } } }
    })
  ]);

  return {
    data: records,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
  };
};

/**
 * Update an existing financial record.
 */
const updateRecord = async (recordId, updateData) => {
  const record = await prisma.record.findUnique({ where: { id: recordId } });
  if (!record) throw new AppError('Record not found', 404);

  const updated = await prisma.record.update({
    where: { id: recordId },
    data: {
      ...(updateData.amount !== undefined && { amount: updateData.amount }),
      ...(updateData.type && { type: updateData.type }),
      ...(updateData.category && { category: updateData.category }),
      ...(updateData.date && { date: new Date(updateData.date) }),
      ...(updateData.notes !== undefined && { notes: updateData.notes })
    },
    include: { user: { select: { id: true, name: true, email: true } } }
  });

  return updated;
};

/**
 * Delete a financial record.
 */
const deleteRecord = async (recordId) => {
  const record = await prisma.record.findUnique({ where: { id: recordId } });
  if (!record) throw new AppError('Record not found', 404);
  await prisma.record.delete({ where: { id: recordId } });
  return { message: 'Record deleted successfully' };
};

module.exports = { createRecord, getAllRecords, updateRecord, deleteRecord };

`

### src\services\user.service.js
`js
// services/user.service.js
const prisma = require('../prisma/prismaClient');
const { registerUser } = require('./auth.service');
const { AppError } = require('../middlewares/error.middleware');

/**
 * Create a new user — delegates password hashing to auth.service.
 */
const createUser = async ({ name, email, password, role }) => {
  return registerUser({ name, email, password, role });
};

/**
 * Fetch all users with optional pagination.
 * @param {number} page  - page number (1-based)
 * @param {number} limit - items per page
 */
const getAllUsers = async ({ page = 1, limit = 10 } = {}) => {
  const skip = (page - 1) * limit;
  const [total, users] = await Promise.all([
    prisma.user.count(),
    prisma.user.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true }
    })
  ]);

  return {
    data: users,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
  };
};

/**
 * Update a user's role and/or status.
 */
const updateUser = async (userId, { role, status }) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('User not found', 404);

  const validRoles = ['ADMIN', 'ANALYST', 'VIEWER'];
  const validStatuses = ['ACTIVE', 'INACTIVE'];

  if (role && !validRoles.includes(role)) throw new AppError('Invalid role', 400);
  if (status && !validStatuses.includes(status)) throw new AppError('Invalid status', 400);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { ...(role && { role }), ...(status && { status }) },
    select: { id: true, name: true, email: true, role: true, status: true, createdAt: true }
  });

  return updated;
};

/**
 * Get a single user by ID.
 */
const getUserById = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, status: true, createdAt: true }
  });
  if (!user) throw new AppError('User not found', 404);
  return user;
};

module.exports = { createUser, getAllUsers, updateUser, getUserById };

`

### src\middlewares\auth.middleware.js
`js
// middlewares/auth.middleware.js
const { verifyToken } = require('../utils/auth');
const prisma = require('../prisma/prismaClient');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, status: true }
    });

    if (!user || user.status !== 'ACTIVE') {
      return res.status(401).json({ message: 'Unauthorized or inactive account' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const authorize = (roles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    
    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
    }
    
    next();
  };
};

module.exports = { authenticate, authorize };

`

### src\middlewares\error.middleware.js
`js
// middlewares/error.middleware.js

/**
 * Centralized error handling middleware.
 * All errors thrown or passed via next(err) land here.
 */
const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.originalUrl} →`, err.message);

  // Zod validation errors
  if (err.name === 'ZodError') {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message
      }))
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }

  // Prisma unique constraint violation
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: `A record with this ${err.meta?.target?.join(', ')} already exists`
    });
  }

  // Prisma record not found
  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, message: 'Resource not found' });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error'
  });
};

/** Helper to create structured API errors */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

module.exports = { errorHandler, AppError };

`

### src\middlewares\validate.middleware.js
`js
// middlewares/validate.middleware.js
const { z } = require('zod');

/**
 * Returns an Express middleware that validates req.body against a Zod schema.
 * On failure it calls next(err) so the centralized error handler picks it up.
 */
const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (err) {
    next(err); // ZodError → caught in errorHandler
  }
};

/* ─── Schemas ─────────────────────────────────────────────────────────────── */

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

const createUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['ADMIN', 'ANALYST', 'VIEWER']).optional()
});

const updateUserSchema = z.object({
  role: z.enum(['ADMIN', 'ANALYST', 'VIEWER']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional()
}).refine((data) => data.role || data.status, {
  message: 'At least one of role or status must be provided'
});

const createRecordSchema = z.object({
  amount: z.number().positive('Amount must be a positive number'),
  type: z.enum(['INCOME', 'EXPENSE']),
  category: z.string().min(1, 'Category is required'),
  date: z.string().optional(),
  notes: z.string().optional()
});

const updateRecordSchema = z.object({
  amount: z.number().positive().optional(),
  type: z.enum(['INCOME', 'EXPENSE']).optional(),
  category: z.string().min(1).optional(),
  date: z.string().optional(),
  notes: z.string().optional()
});

module.exports = {
  validate,
  loginSchema,
  createUserSchema,
  updateUserSchema,
  createRecordSchema,
  updateRecordSchema
};

`

