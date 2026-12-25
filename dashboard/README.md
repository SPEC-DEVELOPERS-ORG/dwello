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
browser storage. `AuthInitializer` calls the store's idempotent `restoreSession()` once at
application startup, before protected routes make redirect decisions. Restoration currently
returns an explicit not-configured result without making a request, so a full page reload
requires signing in again.

This is separate from automatic `/auth/refresh` token rotation, which operates while the
single-page application is running. Persistent restoration requires a backend-supported
secure HttpOnly refresh-cookie or equivalent BFF session restoration. The future service
integration must use the agreed endpoint and Axios credential handling, validate the
backend session and retrieve the authenticated user, then verify the administrator role.

## Status

🚧 To be initialized by mentors.
