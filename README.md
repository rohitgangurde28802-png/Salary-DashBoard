# 💰 Salary View — India Salary Analyzer

A location-aware, India-specific salary analysis platform for HR professionals and employees. Built with a modern full-stack architecture.

## Features (Phase 1 MVP)

- **Salary Calculator** — Gross-to-net breakdown with complete India tax rules (FY 2025-26)
- **Tax Engine** — Both Old & New regime, slab-wise breakdown, rebate u/s 87A, surcharge, 4% cess
- **Professional Tax** — State-wise PT for Maharashtra, Karnataka, Tamil Nadu, and more
- **PF Calculation** — EPF with ₹15K/month basic cap
- **Location-aware** — Pincode-based locality lookup (50+ major Indian city pincodes)
- **Salary Benchmarks** — Role/experience/location benchmark data with confidence scores
- **Resume Parser** — PDF/TXT upload with keyword-based role, skill, and experience extraction
- **Audit Trail** — Full audit logging of all system actions
- **Data Provenance** — Confidence indicators and source attribution on all data
- **Auth** — JWT + refresh tokens, role-based access (HR/Employee/Admin)

## Tech Stack

| Layer     | Technology |
|-----------|-----------|
| Backend   | Node.js + Express + TypeScript |
| Database  | PostgreSQL + Prisma ORM |
| Frontend  | React 18 + TypeScript + Vite |
| Charts    | Recharts |
| Auth      | JWT (access + refresh tokens) |
| Validation| Zod |

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+ (running locally)

### 1. Database Setup

```bash
# Create the PostgreSQL database
createdb salary_view
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies (already done if you cloned)
npm install

# Configure database URL in .env (edit if needed)
# DATABASE_URL="postgresql://postgres:password@localhost:5432/salary_view?schema=public"

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init

# Seed the database (tax slabs, pincodes, benchmarks)
npm run prisma:seed

# Start the backend server
npm run dev
# → Server runs at http://localhost:5000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies (already done if you cloned)
npm install

# Start the dev server
npm run dev
# → App runs at http://localhost:5173
```

### 4. Run Tests

```bash
cd backend
npm test
# → 19 tests pass (tax engine, PF, professional tax)
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Logout |
| POST | `/api/salary/calculate` | Calculate salary breakdown |
| GET  | `/api/salary/benchmarks` | Search salary benchmarks |
| GET  | `/api/salary/history` | Get user's calculation history |
| GET  | `/api/location/search` | Search by pincode or locality |
| GET  | `/api/location/:pincode` | Get location details |
| GET  | `/api/location/states` | List all states |
| POST | `/api/resume/upload` | Upload and parse resume |
| GET  | `/api/resume/:id` | Get parsed resume data |
| GET  | `/api/reports/audit` | View audit trail |

## Project Structure

```
Salary View/
├── backend/
│   ├── prisma/schema.prisma     # Database schema (10 models)
│   ├── src/
│   │   ├── index.ts             # Express server entry
│   │   ├── config/              # Database, environment config
│   │   ├── middleware/          # Auth, validation, error handling
│   │   ├── modules/
│   │   │   ├── auth/            # JWT auth (register/login/refresh)
│   │   │   ├── salary/          # Tax engine + salary calculator
│   │   │   ├── location/        # Pincode lookup
│   │   │   ├── resume/          # PDF parser (Phase 1 stub)
│   │   │   └── reports/         # Audit trail + export stub
│   │   ├── seeds/               # Tax slabs, pincodes, benchmarks
│   │   └── utils/               # Logger, audit trail
│   └── tests/                   # Tax engine unit tests
├── frontend/
│   ├── src/
│   │   ├── App.tsx              # Router with auth guards
│   │   ├── context/             # Auth context provider
│   │   ├── pages/               # Login, Dashboard, Calculator, etc.
│   │   ├── components/          # Layout, TaxBreakdown charts
│   │   ├── services/            # API client with interceptors
│   │   └── types/               # TypeScript interfaces
│   └── index.html
└── docs/
```

## Data Sources & Confidence

| Data | Source | Confidence | Update Cadence |
|------|--------|-----------|----------------|
| Tax Slabs | Income Tax Dept of India (FY 2025-26) | HIGH | Annual |
| Professional Tax | State government notifications | HIGH | Annual |
| Salary Benchmarks | AmbitionBox/Glassdoor aggregations | MEDIUM | Quarterly |
| Pincodes | India Post directory | HIGH | Static |

## Phased Roadmap

- **Phase 1** (Current) — Foundations: Auth, tax engine, salary calculator, location, resume stub
- **Phase 2** — MVP Completion: PDF/CSV export, enhanced resume parsing, data ingestion pipeline
- **Phase 3** — Enhancements: Tenure projections, multi-role modeling, advanced analytics, RBAC
- **Phase 4** — Maturation: Compliance, deeper audit, extended data sources, production hardening
