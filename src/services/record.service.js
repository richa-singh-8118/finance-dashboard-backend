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
