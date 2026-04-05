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
