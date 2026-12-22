# Dwello Admin Dashboard — Project Audit

**Audit date:** 2026-12-22  
**Scope:** Read-only review of `dashboard/`, relevant `backend/` code and schema, and relevant `frontend/` code. No application code or dependencies were changed.

## Project overview

Dwello has three separate applications: a shared Express/TypeScript backend, a public React application, and a standalone React application intended for administration. The dashboard has its own package manifest, Vite server configuration, TypeScript setup, environment file, and dependencies. The backend README says both clients should use the shared backend; the dashboard should not create a second backend.

At the time of review, the dashboard is a small scaffold, not an operational admin product. The backend has property-owner and public listing APIs, but no implemented admin-management API module. Database tables and comments describe some moderation concepts that the API does not yet expose.

## Dashboard: current structure and status

Tracked application files found:

```text
dashboard/
├── .env.example
├── index.html
├── package.json
├── package-lock.json
├── public/
│   └── favicon.svg
├── src/
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   ├── vite-env.d.ts
│   └── lib/
│       └── api.ts
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

There is no existing dashboard docs directory, component library, layout, page folder, route configuration, domain model, mock-data module, state library, or dashboard test/lint script.

`src/main.tsx` mounts `App` in React `StrictMode`. `App.tsx` renders one centered scaffold screen and calls `getHealth()` on mount. It presents loading, success, and error states for that backend health check. This is the only dashboard feature/API call found; it is not an admin dashboard. `src/index.css` imports Tailwind CSS, and `vite.config.ts` enables the React and Tailwind Vite plugins. Vite dev and preview use port **5174** with `strictPort`.

`src/lib/api.ts` is a small `fetch` JSON wrapper. It uses `VITE_API_BASE_URL`, defaulting to `http://localhost:4000/api/v1`, sends a JSON content-type header, and throws an `Error` for non-2xx responses using the backend error message when available. It has no token injection, session handling, cancellation, retry, or response schema validation. Its `HealthResponse` type omits the backend's `version` field; the current health display only reads `status`.

`dashboard/.env.example` documents the shared backend URL and warns against putting secrets in browser-exposed `VITE_` variables. The backend's CORS configuration includes localhost ports 5173 and 5174.

### Declared and installed dashboard dependencies

`npm ls --depth=0` showed the installed versions below, which align with the dashboard package manifest:

| Package | Installed version | Purpose/status |
| --- | --- | --- |
| `react`, `react-dom` | 19.3.1 | UI runtime |
| `vite` | 8.4.2 | Dev server and build |
| `typescript` | 7.0.2 | Strict TypeScript build |
| `@vitejs/plugin-react` | 6.3.1 | React/Vite integration |
| `tailwindcss` | 4.3.5, `@tailwindcss/vite` 4.3.5 | Styling |
| `@types/react`, `@types/react-dom`, `@types/node` | 19.3.3, 19.3.0, 26.6.12 | Types |

The scripts are `dev`, `build` (`tsc -b && vite build`), `preview`, and `typecheck` (`tsc -b`). There are no test or lint scripts and no routing, forms, table, chart, icon, or query/state libraries declared for the dashboard.

## Relevant backend domain and data model

The backend is Express 5 with TypeScript, Supabase Auth/Database access through `@supabase/supabase-js`, Zod schemas, and generated OpenAPI documentation. Its API v1 mounts only `health`, `auth`, `cities`, and `properties` modules (`backend/src/modules/index.ts`). The database migration is `backend/supabase/migrations/20261215000000_initial_schema.sql`.

The migration defines:

- **Profiles:** one profile per Supabase auth user; roles are `renter`, `owner`, and `admin`. Profile data includes name, phone, owner-verification boolean/timestamp, avatar storage path, soft-deletion timestamp/reason, and timestamps. A database trigger prevents self-registration as admin. Accounts are not hard-deleted, and a deleted account cannot be restored.
- **Properties:** owner, title/description/type, city and location, monthly ETB rent/deposit, bedrooms/bathrooms/area/furnishing/amenities/availability, status and review metadata. Statuses are `draft`, `pending_review`, `active`, `rented`, `rejected`, `archived`. Active/rejected rows require review metadata; rejected rows require a reason. Database triggers restrict approval/rejection to an active admin profile and archive draft, pending, and active listings when an owner is soft-deleted.
- **Cities:** reference data with region and active flag; the migration seeds eight Ethiopian cities.
- **Property images:** property-linked storage paths and ordering. The current property API response does not expose image records or image URLs.
- **Inquiries:** renter/property/message and `new`/`read`/`closed` status.
- **Reports:** property, optional reporter, reason (`scam`, `fake_photos`, `wrong_price`, `not_available`, `duplicate`, `other`), details, review status (`open`, `reviewing`, `resolved`, `dismissed`), reviewer, and resolution note.
- **Favorites:** renter/property relation.

Relationships include profiles to their properties and moderation records; properties to cities, images, inquiries, reports, and favorites. RLS is enabled with no client policies; the migration and README state the Express backend uses the Supabase service-role client and is responsible for authorization.

## Existing API and response contracts

The API base is `http://localhost:4000/api/v1` by default. The Swagger UI is `/api/docs` and raw OpenAPI is `/api/docs/openapi.json` when docs are enabled (enabled by default outside production). Unless noted, errors use `{ "error": { "code": "...", "message": "...", "details": ... } }`. Pagination is `?page=1&pageSize=20`, default page size 20, maximum 50; lists return `{ data: [...], pagination: { page, pageSize, total, totalPages } }`.

### Authentication and health

| Method and path | Purpose and request | Response | Auth |
| --- | --- | --- | --- |
| `GET /health` | Service status; no request data | `{ status, service, version, uptime, timestamp, supabaseConfigured }` | None |
| `POST /auth/register` | `email`, password (8–72 chars), `fullName` (2–120), optional phone, role (`renter` or `owner`; default renter) | HTTP 201 `{ emailConfirmationRequired, user, session }`; user/session can be null pending email confirmation | None; admin registration is disallowed |
| `POST /auth/login` | `{ email, password }` | `{ user, session }` | None |
| `POST /auth/refresh` | `{ refreshToken }` | `{ user, session }` | None |
| `POST /auth/logout` | No body | HTTP 204 | Bearer token; revokes all user sessions |
| `GET /auth/me` | Current profile | `{ user }` with `id`, `email`, `fullName`, `phone`, `role`, `isVerified`, `avatarPath`, `createdAt` | Bearer token |

Login/refresh responses include a profile and `{ accessToken, refreshToken, expiresAt, tokenType }`. Clients send `Authorization: Bearer <accessToken>`. Credential endpoints are rate-limited to 20 requests per 15 minutes per IP. Supabase Auth is accessed through the backend; browser clients should not connect directly to Supabase.

### Cities and properties

| Method and path | Purpose and request | Response | Auth |
| --- | --- | --- | --- |
| `GET /cities` | List active cities | `{ data: [{ id, name, region }] }` | None |
| `GET /properties` | Search **active/public** listings. Query: `cityId`, `subCity` (partial, case-insensitive), `propertyType`, `minPrice`, `maxPrice`, `minBedrooms`, `furnished`, `sort` (`newest`, `price_asc`, `price_desc`), `page`, `pageSize` | Paginated `Property` rows | None |
| `GET /properties/:id` | Fetch listing detail | `{ data: Property }` | Optional bearer; non-active rows are visible to the owner or admin, otherwise treated as not found |
| `GET /properties/mine` | Owner's listings; optional `status` and pagination | Paginated `Property` rows | Owner only |
| `POST /properties` | Owner creates a draft. Required body: `title`, `propertyType`, `cityId`, `monthlyRent`; optional: `description`, `subCity`, `area`, `latitude`, `longitude`, `depositAmount`, `bedrooms`, `bathrooms`, `areaSqm`, `isFurnished`, `amenities`, `availableFrom`. Latitude/longitude are paired. | HTTP 201 `{ data: Property }` | Owner only |
| `PATCH /properties/:id` | Partial body using the same listing fields as create; at least one field is required. Optional nullable fields can be cleared with `null`. | `{ data: Property, sentBackToReview: boolean }` | Owner only |
| `POST /properties/:id/submit` | Owner submits/resubmits a listing to review | `{ data: Property }` | Owner only |
| `POST /properties/:id/archive` | Owner hides their listing | `{ data: Property }` | Owner only |
| `POST /properties/:id/mark-rented` | Owner marks an active listing rented | `{ data: Property }` | Owner only |
| `DELETE /properties/:id` | Delete a draft only; submitted listings must be archived | HTTP 204 | Owner only |

`Property` responses include listing details, status/rejection reason, dates, city `{ id, name }`, and owner `{ id, fullName, isVerified }`. The backend schema does **not** include owner email, verification evidence, or property images. Updating price, deposit, location, or type of an active listing sends it back to `pending_review`. No current property route allows an admin to list every status, approve, reject, or otherwise moderate a listing.

## Authentication and authorization architecture

`backend/src/shared/auth/middleware.ts` verifies Supabase access tokens, loads the associated profile, rejects deleted accounts, and provides `requireRole(...)`. Current API routes use `requireAuth` plus `requireRole('owner')` for owner listing operations. **No mounted route currently uses `requireRole('admin')`.** Although admins can log in and can view unpublished properties by ID, there are no admin action/list endpoints. Admin promotion is described as manual; how that is performed operationally is not specified in the inspected source.

The dashboard currently has no login page, auth provider, protected routes, token handling, or authorization logic. Its health request is unauthenticated. For future real integration, the backend—not hidden UI controls—must enforce administrator permissions.

## Main frontend: conventions and reusable reference

The public application is a separate React/Vite/TypeScript project. It uses React 19, Tailwind CSS 4, and `react-router-dom` 7.18.8, with a public `BrowserRouter`, shared public layout/navigation, property cards, and mock property data. Most public routes remain placeholder pages; `src/services/mocks/properties.ts` contains six hand-authored property examples, and `src/lib/format.ts` formats ETB amounts.

Existing visual cues in `frontend/src/index.css` include forest greens (`#2f654d`, `#183a2d`), a warm off-white/cream palette (`#f7f8f5`, `#f4f1e8`), muted text and fine borders, Inter/system sans-serif, and Georgia serif headings. The logo is a styled text/letter mark in `src/components/Logo.tsx`. These are useful **brand references**, not a shared dashboard component/theme package.

The public app's `src/lib/api.ts` is another minimal wrapper similar to the dashboard's. A source search found no consumers of it outside that file and no implemented public auth/session flow. Existing frontend components depend on the public router and CSS classes and should not be imported into the independently built dashboard. Reuse the visual language and domain vocabulary, not cross-app runtime code or duplicated dependencies.

## Problems, limitations, and observations

1. The dashboard's only screen depends on a live health endpoint, so it is not yet a self-contained mock-data UI.
2. The backend README describes an admin-approval property lifecycle, and the migration enforces review metadata, but the actual mounted API exposes no admin review queue or approval/rejection operations.
3. The schema contains user, inquiry, and report data relevant to administration, but no corresponding admin list/update APIs. Profile soft deletion is irreversible and automatically archives certain owner listings; moderation policy for admin-initiated account removal needs explicit product decisions.
4. `GET /properties` only covers active listings; `GET /properties/mine` only covers the authenticated owner. These are not admin inventory endpoints.
5. Image storage rows exist, but the property response omits images. Review-detail UI cannot rely on backend-provided images yet.
6. Verification is represented as `is_verified`/`verified_at`; there is no verification evidence/document model or admin verification endpoint in the inspected schema/API.
7. No aggregate statistics, activity log, notification, settings, or city-management APIs/models were found. Those should not be presented as existing functionality.
8. Dashboard API errors are thrown as `Error`; there is no shared typed API error, request cancellation, or auth-aware client. A future service layer should preserve backend errors and model loading/error states explicitly.
9. At inspection time, `git status --short` showed pre-existing changes to `dashboard/package-lock.json` and `frontend/package-lock.json`. They were left untouched; this audit did not modify them.

