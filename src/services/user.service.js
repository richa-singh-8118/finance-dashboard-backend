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
