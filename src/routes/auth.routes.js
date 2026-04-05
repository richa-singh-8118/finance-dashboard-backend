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
