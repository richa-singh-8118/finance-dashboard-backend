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
