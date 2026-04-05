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
