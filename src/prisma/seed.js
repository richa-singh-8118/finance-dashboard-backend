// prisma/seed.js — Demo seed data script
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

async function main() {
  console.log('🌱 Starting database seed...');

  // ── Clean slate ────────────────────────────────────────────────────────────
  await prisma.record.deleteMany();
  await prisma.user.deleteMany();
  console.log('🗑️  Cleared existing data');

  // ── Seed Users ─────────────────────────────────────────────────────────────
  const [adminPass, analystPass, viewerPass] = await Promise.all([
    hashPassword('admin123'),
    hashPassword('analyst123'),
    hashPassword('viewer123')
  ]);

  const admin = await prisma.user.create({
    data: {
      name: 'Alice Admin',
      email: 'admin@finance.dev',
      password: adminPass,
      role: 'ADMIN',
      status: 'ACTIVE'
    }
  });

  const analyst = await prisma.user.create({
    data: {
      name: 'Bob Analyst',
      email: 'analyst@finance.dev',
      password: analystPass,
      role: 'ANALYST',
      status: 'ACTIVE'
    }
  });

  await prisma.user.create({
    data: {
      name: 'Carol Viewer',
      email: 'viewer@finance.dev',
      password: viewerPass,
      role: 'VIEWER',
      status: 'ACTIVE'
    }
  });

  console.log('👥 Created 3 users (admin, analyst, viewer)');

  // ── Seed Financial Records ─────────────────────────────────────────────────
  const records = [
    // Income records
    { amount: 85000, type: 'INCOME', category: 'Salary',      date: '2024-01-15', notes: 'Monthly salary - January',   createdBy: admin.id },
    { amount: 12000, type: 'INCOME', category: 'Freelance',   date: '2024-01-22', notes: 'Web design project',          createdBy: admin.id },
    { amount: 85000, type: 'INCOME', category: 'Salary',      date: '2024-02-15', notes: 'Monthly salary - February',  createdBy: admin.id },
    { amount: 5500,  type: 'INCOME', category: 'Investment',  date: '2024-02-28', notes: 'Stock dividends',             createdBy: analyst.id },
    { amount: 85000, type: 'INCOME', category: 'Salary',      date: '2024-03-15', notes: 'Monthly salary - March',     createdBy: admin.id },
    { amount: 18000, type: 'INCOME', category: 'Freelance',   date: '2024-03-20', notes: 'Mobile app development',     createdBy: admin.id },
    { amount: 85000, type: 'INCOME', category: 'Salary',      date: '2024-04-15', notes: 'Monthly salary - April',     createdBy: admin.id },
    { amount: 7200,  type: 'INCOME', category: 'Investment',  date: '2024-04-30', notes: 'Quarterly dividends',        createdBy: analyst.id },
    { amount: 85000, type: 'INCOME', category: 'Salary',      date: '2024-05-15', notes: 'Monthly salary - May',       createdBy: admin.id },
    { amount: 3000,  type: 'INCOME', category: 'Other',       date: '2024-05-25', notes: 'Bonus payment',              createdBy: admin.id },
    { amount: 85000, type: 'INCOME', category: 'Salary',      date: '2024-06-15', notes: 'Monthly salary - June',      createdBy: admin.id },

    // Expense records
    { amount: 22000, type: 'EXPENSE', category: 'Rent',         date: '2024-01-01', notes: 'Office rent - January',     createdBy: admin.id },
    { amount: 4500,  type: 'EXPENSE', category: 'Utilities',    date: '2024-01-10', notes: 'Electricity & Internet',    createdBy: admin.id },
    { amount: 8200,  type: 'EXPENSE', category: 'Software',     date: '2024-01-12', notes: 'Annual SaaS subscriptions', createdBy: analyst.id },
    { amount: 22000, type: 'EXPENSE', category: 'Rent',         date: '2024-02-01', notes: 'Office rent - February',    createdBy: admin.id },
    { amount: 3800,  type: 'EXPENSE', category: 'Utilities',    date: '2024-02-08', notes: 'Monthly utilities',         createdBy: admin.id },
    { amount: 15000, type: 'EXPENSE', category: 'Marketing',    date: '2024-02-20', notes: 'Social media ads',          createdBy: analyst.id },
    { amount: 22000, type: 'EXPENSE', category: 'Rent',         date: '2024-03-01', notes: 'Office rent - March',       createdBy: admin.id },
    { amount: 6700,  type: 'EXPENSE', category: 'Equipment',    date: '2024-03-10', notes: 'New laptop purchase',       createdBy: admin.id },
    { amount: 4200,  type: 'EXPENSE', category: 'Utilities',    date: '2024-03-09', notes: 'Monthly utilities',         createdBy: admin.id },
    { amount: 22000, type: 'EXPENSE', category: 'Rent',         date: '2024-04-01', notes: 'Office rent - April',       createdBy: admin.id },
    { amount: 9500,  type: 'EXPENSE', category: 'Travel',       date: '2024-04-18', notes: 'Client meeting - NYC',      createdBy: analyst.id },
    { amount: 22000, type: 'EXPENSE', category: 'Rent',         date: '2024-05-01', notes: 'Office rent - May',         createdBy: admin.id },
    { amount: 5100,  type: 'EXPENSE', category: 'Marketing',    date: '2024-05-15', notes: 'Content creation',          createdBy: analyst.id },
    { amount: 22000, type: 'EXPENSE', category: 'Rent',         date: '2024-06-01', notes: 'Office rent - June',        createdBy: admin.id },
    { amount: 3900,  type: 'EXPENSE', category: 'Utilities',    date: '2024-06-08', notes: 'Monthly utilities',         createdBy: admin.id }
  ];

  await prisma.record.createMany({
    data: records.map((r) => ({ ...r, date: new Date(r.date) }))
  });

  console.log(`📊 Created ${records.length} financial records`);
  console.log('\n✅ Seed completed successfully!');
  console.log('\n📋 Demo Credentials:');
  console.log('   Admin   → admin@finance.dev   / admin123');
  console.log('   Analyst → analyst@finance.dev / analyst123');
  console.log('   Viewer  → viewer@finance.dev  / viewer123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
