# Dwello

A platform for finding, listing, and managing housing and accommodation.

## Overview

Dwello aims to make housing simple for everyone involved:

- **Listings** — browse, search, and filter available places.
- **Bookings / applications** — request, apply, and manage stays.
- **Management** — tools for owners/admins to manage properties and tenants.
- **Accounts & roles** — role-based access for users, owners, and admins.

## Status

🚧 Early development — structure and features are being defined.

## Getting Started

**Stack:** Backend — Node.js, Express, TypeScript, Supabase · Frontend & Dashboard — React, TypeScript, Vite, Tailwind CSS.

Requires Node.js 20+. Each app is independent and has its own `package.json` and `.env`.

```bash
# 1. Backend (http://localhost:4000, health check: GET /api/v1/health, API docs: /api/docs)
cd backend && cp .env.example .env && npm install && npm run dev

# 2. Frontend (http://localhost:5173)
cd frontend && cp .env.example .env && npm install && npm run dev

# 3. Dashboard (http://localhost:5174)
cd dashboard && cp .env.example .env && npm install && npm run dev
```

| Script              | backend                   | frontend / dashboard        |
| ------------------- | ------------------------- | --------------------------- |
| `npm run dev`       | `tsx watch` with reload   | Vite dev server             |
| `npm run build`     | Compile TS to `dist/`     | Type-check + Vite build     |
| `npm start` / `npm run preview` | Run compiled server | Preview production build |
| `npm run typecheck` | `tsc --noEmit`            | `tsc -b`                    |

Supabase credentials live **only** in `backend/.env`; the frontend and dashboard talk to Supabase through the backend's REST API.

## Maintained by

[SPEC Developers](https://github.com/SPEC-DEVELOPERS-ORG)

## Project Structure

This project is organized as a monorepo with three applications sharing **one** centralized backend:

```
dwello/
├── backend/     # Database, auth, shared services, APIs, core business logic (single source of truth)
├── dashboard/   # Admin dashboard — own env config, administrative operations
└── frontend/    # User-facing app — user interactions and role-based access control (RBAC)
```

> **Important:** The dashboard and frontend both connect to the **same** backend. Do not create separate backends for them.

Mentors initialize each of the three applications and keep the implementation clean.
