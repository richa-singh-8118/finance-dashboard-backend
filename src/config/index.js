// config/index.js
require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 3000,
  JWT_SECRET: process.env.JWT_SECRET || 'your_secret_key',
  NODE_ENV: process.env.NODE_ENV || 'development',
  ROLES: {
    ADMIN: 'ADMIN',
    ANALYST: 'ANALYST',
    VIEWER: 'VIEWER'
  },
  USER_STATUS: {
    ACTIVE: 'ACTIVE',
    INACTIVE: 'INACTIVE'
  },
  RECORD_TYPE: {
    INCOME: 'INCOME',
    EXPENSE: 'EXPENSE'
  }
};
