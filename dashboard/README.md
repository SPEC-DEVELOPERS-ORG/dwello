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

## Authentication

The dashboard uses the backend `/auth/login`, `/auth/me`, `/auth/refresh`, and `/auth/logout`
endpoints. Access and refresh tokens are kept in memory only and are never persisted to
browser storage. Reloading the dashboard requires signing in again; persistent sessions
require a future secure HttpOnly refresh-cookie or backend-for-frontend flow.

## Status

🚧 To be initialized by mentors.
