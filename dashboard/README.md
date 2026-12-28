# Dwello — Dashboard

The **admin dashboard** for Dwello, dedicated to administrative operations and management.

It has its **own environment configuration** and connects to the shared [backend](../backend) — it must **not** use a separate backend.

## Responsibilities

- Administrative operations and management workflows.
- Admin-facing views, reports, and controls.
- Consumes the shared backend APIs.

## Environment

Copy `.env.example` to `.env` and configure `VITE_API_BASE_URL` for the shared backend.
The default development value is `http://localhost:4000/api/v1`.

`VITE_ADMIN_DATA_MODE` controls data providers for Overview, Properties, Users, and Reports:

- Set `VITE_ADMIN_DATA_MODE=mock` for local development with mock data. This is the default when the variable is omitted in development.
- Set `VITE_ADMIN_DATA_MODE=api` to use the shared backend API.
- Production defaults to API mode and rejects an explicit `mock` value so production never silently serves mock dashboard data.

Invalid values fail configuration instead of selecting a provider implicitly.

## Authentication

The dashboard uses the backend `/auth/login`, `/auth/me`, `/auth/refresh`, and `/auth/logout`
endpoints. Access and refresh tokens are kept in memory only and are never persisted to
browser storage. `AuthInitializer` calls the store's idempotent `restoreSession()` once at
application startup, before protected routes make redirect decisions. Restoration currently
returns an explicit not-configured result without making a request, so a full page reload
requires signing in again.

This is separate from automatic `/auth/refresh` token rotation, which operates while the
single-page application is running. Persistent restoration requires a backend-supported
secure HttpOnly refresh-cookie or equivalent BFF session restoration. The future service
integration must use the agreed endpoint and Axios credential handling, validate the
backend session and retrieve the authenticated user, then verify the administrator role.

## Development

Install dependencies and run the dashboard from `dashboard/`:

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev` — start the Vite dev server on `http://localhost:5174`
- `npm run typecheck` — run TypeScript project checks (`tsc -b`)
- `npm run build` — typecheck and create a production build
- `npm run preview` — preview the production build on `http://localhost:5174`

## Features

- **Overview** — platform counts and (in mock mode) review queue, open reports queue, and property lifecycle breakdown.
- **Properties** — searchable, filterable listing inventory (status, type, city via `GET /cities` in API mode) with inspection drawer and approve/reject actions.
- **Users** — searchable, filterable user directory with detail drawer, owner verification toggle, and owned listings.
- **Reports** — searchable, filterable reports directory with overview counts and status moderation actions.

During local development, `ProtectedRoutes` includes a temporary `import.meta.env.DEV`-gated bypass until an administrator account is provisioned in the database. Production builds (`vite build`) always enforce authentication.
