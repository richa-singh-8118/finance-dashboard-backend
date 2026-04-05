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
