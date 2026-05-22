# 🧪 Test Case Management System

A full-stack Test Case Management application built with React, Node.js, Express, PostgreSQL, and Redis.

## Features

### 1. **User Authentication & RBAC**
- JWT-based authentication with registration and login
- Four user roles: Admin, Test Lead, Tester, Read-Only
- Role-based access control on both frontend and backend

### 2. **Project Management**
- Create and manage multiple test projects
- Assign team members to projects
- Track project versions and status

### 3. **Test Case Management**
- Create, edit, delete test cases with rich attributes
- Priority (Low, Medium, High, Critical)
- Type (Functional, Integration, Regression, Smoke, UI, API)
- Test steps with expected results
- Tags and labels for categorization
- Bulk operations (delete, update priority)
- Search and filter by multiple criteria

### 4. **Test Suite Management**
- Organize test cases into suites
- Execute entire test suites
- Suite-level reporting

### 5. **Test Execution**
- Execute test cases with status (Pass, Fail, Blocked, Skipped)
- Add comments and defect IDs
- File attachments for test evidence
- Assign test cases to testers
- Execution history and audit trail

### 6. **Dashboard & Analytics**
- Test execution summary with stats
- Interactive charts (Pie, Bar, Line)
- Pass rate, coverage, and defect density metrics
- Tester progress tracking
- Priority-wise test distribution

### 7. **Performance**
- Lazy loading with React.lazy() and Suspense
- Pagination for all lists
- Redis caching for analytics, suites, and project metadata
- Rate limiting on all API endpoints
- Input validation and XSS protection

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router, Recharts, Axios |
| Backend | Node.js, Express.js, Prisma ORM |
| Database | PostgreSQL |
| Cache | Redis |
| Auth | JWT (JSON Web Tokens) |
| API Docs | Swagger/OpenAPI |

## Setup Instructions

### Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- Redis (optional, app runs without it)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd test-case-manager
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your database credentials
# DATABASE_URL="postgresql://user:password@localhost:5432/testcase_manager"

# Generate Prisma client
npx prisma generate

# Push database schema
npx prisma db push

# Seed demo data
node prisma/seed.js

# Start development server
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

### 4. Access the Application

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| API Docs | http://localhost:5000/api-docs |

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@testcase.com | password123 |
| **Test Lead** | lead@testcase.com | password123 |
| **Tester** | tester@testcase.com | password123 |
| **Read Only** | readonly@testcase.com | password123 |

A sample project **"E-Commerce Web Application"** with pre-populated test cases, suites, and executions is created during seeding.

## API Documentation

When the server is running, visit `http://localhost:5000/api-docs` for interactive Swagger documentation.

### API Endpoints

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/profile | Authenticated |
| GET/POST | /api/projects | Authenticated (roles vary) |
| GET/POST/PUT/DELETE | /api/testcases | Authenticated (roles vary) |
| GET/POST/PUT/DELETE | /api/testsuites | Authenticated (roles vary) |
| GET/POST | /api/testexecutions | Authenticated (roles vary) |
| GET/POST/PUT | /api/users | Admin only |
| GET | /api/analytics/dashboard | Authenticated |

## Project Structure

```
test-case-manager/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema
│   │   └── seed.js          # Demo data seeder
│   ├── src/
│   │   ├── config/          # Database, Redis, Auth config
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Auth, RBAC, Validation, Rate limiting
│   │   ├── routes/          # Express routes
│   │   ├── services/        # Business logic & caching
│   │   ├── utils/           # Helper functions
│   │   ├── index.js         # Server entry point
│   │   └── swagger.js       # API documentation
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/      # Shared components
│   │   ├── context/         # React contexts (Auth, Theme, Project)
│   │   ├── pages/           # Page components
│   │   ├── services/        # API client
│   │   ├── App.js           # Root with lazy routes
│   │   ├── index.js         # Entry point
│   │   └── index.css        # Global styles
│   └── package.json
└── README.md
```

## Performance Features

- **Redis Caching**: Analytics (15 min), Test Suites (30 min), Project Metadata (1 hour)
- **Rate Limiting**: Auth (5/15min), Test Cases (100/hr), Executions (200/hr), Analytics (50/hr)
- **Lazy Loading**: All route components use React.lazy() with Suspense
- **Pagination**: All list endpoints support pagination
- **Input Validation**: Joi schemas validate all inputs
- **Security**: Helmet, XSS sanitization, SQL injection prevention via Prisma

## Bonus Features Implemented

- ✅ Dark mode theme toggle
- ✅ Demo credentials for all roles
- ✅ Pre-populated sample data
- ✅ Swagger API documentation
- ✅ Email notification service (placeholder)
- ✅ File upload for test attachments

