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
