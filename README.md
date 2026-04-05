# 💰 Finance Dashboard API

A production-grade RESTful API for a Finance Dashboard system, featuring Role-Based Access Control (RBAC), JWT authentication, and real-time financial analytics — built as an internship evaluation project.

---

## 🛠️ Tech Stack

| Layer        | Technology                     |
|--------------|-------------------------------|
| Runtime      | Node.js v18+                  |
| Framework    | Express.js v5                 |
| ORM          | Prisma v5                     |
| Database     | SQLite (dev) / PostgreSQL (prod) |
| Auth         | JWT + bcryptjs                |
| Validation   | Zod                           |
| Security     | Helmet, CORS                  |
| Logging      | Morgan                        |

---

## 📁 Project Structure

```
finance-dashboard-api/
├── app.js                  # Express app factory (no port binding)
├── server.js               # Entry point — binds port, connects DB
├── config/
│   └── index.js            # Centralized env config & constants
├── prisma/
│   ├── schema.prisma       # Data models
│   ├── prismaClient.js     # Singleton PrismaClient export
│   └── seed.js             # Demo data seeder
├── routes/
│   ├── auth.routes.js
│   ├── user.routes.js
│   ├── record.routes.js
│   └── dashboard.routes.js
├── controllers/
│   ├── auth.controller.js
│   ├── user.controller.js
│   ├── record.controller.js
│   └── dashboard.controller.js
├── services/
│   ├── auth.service.js
│   ├── user.service.js
│   ├── record.service.js
│   └── dashboard.service.js
├── middlewares/
│   ├── auth.middleware.js    # JWT authenticate + authorize(roles)
│   ├── validate.middleware.js # Zod schema validation factory
│   └── error.middleware.js   # Centralized error handler + AppError
├── utils/
│   └── auth.js              # hashPassword, comparePassword, generateToken
├── .env.example
├── .gitignore
└── package.json
```

---

## ⚡ Setup Instructions

### 1. Clone & Install

```bash
git clone <repo-url>
cd finance-dashboard-api
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env — set JWT_SECRET to a strong random string
```

### 3. Set Up Database & Seed

```bash
# Push schema to SQLite and generate Prisma client
npm run db:push

# Seed demo data (3 users + 26 financial records)
npm run db:seed
```

> One-liner: `npm run setup` does both steps above.

### 4. Start the Server

```bash
# Development (auto-restart on file changes)
npm run dev

# Production
npm start
```

Server runs at: **http://localhost:3000**

---

## 🔑 Demo Credentials (after seeding)

| Role     | Email                    | Password    |
|----------|--------------------------|-------------|
| Admin    | admin@finance.dev        | admin123    |
| Analyst  | analyst@finance.dev      | analyst123  |
| Viewer   | viewer@finance.dev       | viewer123   |

---

## 📡 API Endpoints

### Auth

| Method | Endpoint         | Access | Description          |
|--------|-----------------|--------|----------------------|
| POST   | /api/auth/login | Public | Login, receive JWT   |

**Request Body:**
```json
{ "email": "admin@finance.dev", "password": "admin123" }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": { "id": "...", "name": "Alice Admin", "role": "ADMIN" }
  }
}
```

---

### Users *(ADMIN only)*

| Method | Endpoint        | Description                   |
|--------|----------------|-------------------------------|
| POST   | /api/users      | Create a new user             |
| GET    | /api/users      | Get all users (paginated)     |
| GET    | /api/users/:id  | Get user by ID                |
| PATCH  | /api/users/:id  | Update role or status         |

**Pagination:** `?page=1&limit=10`

---

### Records

| Method | Endpoint          | Access                   | Description              |
|--------|------------------|--------------------------|--------------------------|
| POST   | /api/records      | ADMIN                    | Create financial record  |
| GET    | /api/records      | ADMIN, ANALYST, VIEWER   | Get records (filtered)   |
| PATCH  | /api/records/:id  | ADMIN                    | Update a record          |
| DELETE | /api/records/:id  | ADMIN                    | Delete a record          |

**Query Filters:** `?type=INCOME&category=Salary&startDate=2024-01-01&endDate=2024-06-30&page=1&limit=10`

---

### Dashboard *(ADMIN + ANALYST)*

| Method | Endpoint                   | Description                         |
|--------|---------------------------|-------------------------------------|
| GET    | /api/dashboard/summary    | Total income, expense, net balance  |
| GET    | /api/dashboard/category   | Category-wise totals (GROUP BY)     |
| GET    | /api/dashboard/trends     | Monthly income/expense (GROUP BY month) |
| GET    | /api/dashboard/recent     | Recent transactions (`?limit=N`)    |

---

## 🔐 Role Permissions Matrix

| Feature                  | ADMIN | ANALYST | VIEWER |
|--------------------------|:-----:|:-------:|:------:|
| Login                    | ✅    | ✅      | ✅     |
| View Records             | ✅    | ✅      | ✅     |
| Create/Edit/Delete Records | ✅  | ❌      | ❌     |
| Dashboard — Summary      | ✅    | ✅      | ❌     |
| Dashboard — Category     | ✅    | ✅      | ❌     |
| Dashboard — Trends       | ✅    | ✅      | ❌     |
| Dashboard — Recent       | ✅    | ✅      | ❌     |
| User Management          | ✅    | ❌      | ❌     |

---

## 🧪 Example Requests (cURL)

```bash
# 1. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@finance.dev","password":"admin123"}'

# 2. Get all records (use token from step 1)
curl http://localhost:3000/api/records \
  -H "Authorization: Bearer <TOKEN>"

# 3. Dashboard summary
curl http://localhost:3000/api/dashboard/summary \
  -H "Authorization: Bearer <TOKEN>"

# 4. Filter records by type and date range
curl "http://localhost:3000/api/records?type=INCOME&startDate=2024-01-01&endDate=2024-03-31" \
  -H "Authorization: Bearer <TOKEN>"
```

---

## 🏗️ Architecture Decisions & Trade-offs

### Separation of Concerns
Routes → validate input → Controllers → delegate to Services → query DB. Controllers are intentionally thin — no business logic.

### SQLite vs PostgreSQL
SQLite is used for development simplicity (zero config, file-based). The Prisma schema is 100% compatible with PostgreSQL — switch by updating `DATABASE_URL` in `.env` and changing `provider = "sqlite"` to `"postgresql"` in `schema.prisma`.

### Zod for Validation
Zod schemas are co-located in `validate.middleware.js` for discoverability. They double as TypeScript-friendly type definitions if the project migrates to TS.

### AppError Pattern
A custom `AppError` class with `statusCode` enables consistent error shaping throughout the stack. Prisma error codes (`P2002`, `P2025`) are mapped to human-readable messages in the centralized handler.

### JWT Token Expiry
Tokens expire in 1 day (`expiresIn: '1d'`). Refresh token support is omitted as a deliberate simplification — would be a natural next step.

### Pagination
All list endpoints support `?page=N&limit=N`. The response includes a `meta` object with `total`, `page`, `limit`, and `totalPages`.

---

## 📦 Available npm Scripts

| Script          | Description                              |
|----------------|------------------------------------------|
| `npm run dev`   | Start with nodemon (hot reload)          |
| `npm start`     | Start in production mode                 |
| `npm run setup` | Push schema + seed (first-time setup)    |
| `npm run db:push` | Apply schema changes to DB            |
| `npm run db:seed` | Run the seed script                   |
| `npm run db:reset` | Reset DB and re-seed               |
| `npm run db:studio` | Open Prisma Studio (DB GUI)        |
