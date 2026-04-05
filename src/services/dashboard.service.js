// services/dashboard.service.js
const prisma = require('../prisma/prismaClient');

/**
 * GET /dashboard/summary
 * Returns total income, total expense, and net balance.
 * Uses raw aggregation queries — no in-memory loops.
 */
const getSummary = async () => {
  const [incomeResult, expenseResult] = await Promise.all([
    prisma.record.aggregate({
      _sum: { amount: true },
      where: { type: 'INCOME' }
    }),
    prisma.record.aggregate({
      _sum: { amount: true },
      where: { type: 'EXPENSE' }
    })
  ]);

  const totalIncome = incomeResult._sum.amount || 0;
  const totalExpense = expenseResult._sum.amount || 0;

  return {
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense
  };
};

/**
 * GET /dashboard/category
 * Returns total amounts grouped by category and type.
 */
const getCategoryBreakdown = async () => {
  const result = await prisma.record.groupBy({
    by: ['category', 'type'],
    _sum: { amount: true },
    _count: { id: true },
    orderBy: { _sum: { amount: 'desc' } }
  });

  return result.map((row) => ({
    category: row.category,
    type: row.type,
    total: row._sum.amount || 0,
    count: row._count.id
  }));
};

/**
 * GET /dashboard/trends
 * Returns monthly totals for INCOME and EXPENSE.
 * Uses raw SQL via prisma.$queryRaw for GROUP BY month.
 */
const getMonthlyTrends = async () => {
  const rows = await prisma.$queryRaw`
    SELECT
      strftime('%Y-%m', date) AS month,
      type,
      SUM(amount)             AS total,
      COUNT(id)               AS count
    FROM "Record"
    GROUP BY month, type
    ORDER BY month ASC
  `;

  return rows.map((row) => ({
    month: row.month,
    type: row.type,
    total: Number(row.total) || 0,
    count: Number(row.count) || 0
  }));
};

/**
 * GET /dashboard/recent
 * Returns the 10 most recent transactions.
 */
const getRecentTransactions = async (limit = 10) => {
  return prisma.record.findMany({
    take: limit,
    orderBy: { date: 'desc' },
    include: { user: { select: { id: true, name: true, email: true } } }
  });
};

module.exports = { getSummary, getCategoryBreakdown, getMonthlyTrends, getRecentTransactions };
