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
