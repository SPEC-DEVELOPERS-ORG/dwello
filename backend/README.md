# Dwello — Backend

The **single, centralized backend** for Dwello. Both the [dashboard](../dashboard) and [frontend](../frontend) connect to this same backend — do not create separate backends for them.

## Responsibilities

- **Database** — data models, migrations, and persistence.
- **Authentication & authorization** — identity, sessions/tokens, and permission checks.
- **Shared services & modules** — reusable domain and infrastructure logic.
- **APIs** — the contract consumed by both the dashboard and frontend.
- **Core business logic** — the single source of truth for all rules.

## Environment

Uses its own `.env` (copy `.env.example`). Keep secrets out of version control.

## API

- Base URL: `http://localhost:4000/api/v1`
- **Swagger UI:** `http://localhost:4000/api/docs` (raw spec: `/api/docs/openapi.json`).
  Enabled by default outside production (`API_DOCS_ENABLED`). In production it also needs `API_DOCS_PASSWORD`
  (user `dwello`).
- Every error uses one shape: `{ "error": { "code": "NOT_FOUND", "message": "...", "details": ... } }`

## Authentication

Login is handled by the backend (Supabase Auth behind it); the frontend and dashboard never talk to Supabase.

| Endpoint | Auth | Purpose |
| --- | --- | --- |
| `POST /auth/register` | – | Register as `renter` or `owner` (admins are promoted manually) |
| `POST /auth/login` | – | Email + password → `{ user, session }` |
| `POST /auth/refresh` | – | Refresh token → new session |
| `POST /auth/logout` | Bearer | Revoke all sessions of the user |
| `GET /auth/me` | Bearer | Current user profile |
| `PATCH /auth/me` | Bearer | Edit `fullName` and/or `phone` (`null` removes the phone) |
| `POST /auth/change-password` | Bearer | `currentPassword` + `newPassword` → `{ user, session }` |
| `POST /auth/forgot-password` | – | Emails a reset link; same answer whether or not the account exists |
| `POST /auth/reset-password` | – | `token` from the link + `newPassword` → `{ user, session }` |

Clients send `Authorization: Bearer <session.accessToken>`. Removed/banned accounts get `403 ACCOUNT_REMOVED`.
Register, login, forgot and reset password are rate-limited (20 requests / 15 min per IP).

- **A verified owner who changes their name or phone loses the verified badge** until an admin verifies them again,
  so nobody can get verified as one person and then pose as another.
- Changing or resetting a password logs out every device; clients must store the returned session.

### Password reset emails (one-time setup in Supabase)

Supabase sends the emails, so no email code or key lives in this backend. Its built-in service only reaches team
members (2 emails per hour), so real users need a provider:

1. **Authentication → Emails → SMTP Settings:** enter the SMTP details of a provider (for example Brevo or Resend).
2. **Authentication → URL Configuration:** set *Site URL* to the frontend address.
3. **Authentication → Emails → Reset password:** make the link in the template

   ```html
   <a href="{{ .SiteURL }}/reset-password?token={{ .TokenHash }}">Reset password</a>
   ```

The frontend's `/reset-password` page sends that token to `POST /auth/reset-password` **when the user submits the
form**, not when the page opens, because the token works once.

Protecting routes in a module (`optionalAuth` allows anonymous requests but still loads the user when a token is sent):

```ts
import { requireAuth, requireRole } from '../../shared/auth/middleware.js';

router.post('/', requireAuth, requireRole('owner'), validate({ body: CreateSchema }), controller.create);
// req.user -> { id, email, fullName, phone, role, isVerified, ... }
```

## Listings (properties)

| Endpoint | Auth | Purpose |
| --- | --- | --- |
| `GET /cities` | – | Cities for filters / forms |
| `GET /properties` | – | Search approved listings: `cityId`, `subCity`, `propertyType`, `minPrice`, `maxPrice`, `minBedrooms`, `furnished`, `sort` (`newest`, `price_asc`, `price_desc`), `page`, `pageSize` |
| `GET /properties/compare?ids=a,b` | – | 2–4 approved listings side by side, in that order: `{ data, unavailableIds }` |
| `GET /properties/:id` | optional | Approved listings are public; owners/admins also see unpublished ones |
| `GET /properties/mine` | owner | My listings, any status (`?status=`) |
| `POST /properties` | owner | Create a draft |
| `PATCH /properties/:id` | owner | Edit my listing |
| `POST /properties/:id/submit` | owner | Send to admin review |
| `POST /properties/:id/archive` | owner | Hide |
| `POST /properties/:id/mark-rented` | owner | Active → rented |
| `DELETE /properties/:id` | owner | Delete a draft (and its photos) |
| `POST /properties/:id/photos` | owner | Upload one photo |
| `PUT /properties/:id/photos/order` | owner | Reorder photos / choose the cover: `{ photoIds: [...] }` |
| `DELETE /properties/:id/photos/:photoId` | owner | Delete a photo |

Lifecycle: `draft → pending_review → active` (admin approval) or `rejected`; owners can archive or mark rented
and resubmit later. **Changing price, deposit, location or type of an approved listing sends it back to
review** (`sentBackToReview: true`) so details can't be swapped after approval.

### Favorites

Any logged-in user has a private list of up to 100 saved listings.

| Endpoint | Purpose |
| --- | --- |
| `GET /favorites` | Saved listings, last saved first: `{ propertyId, savedAt, property }` |
| `GET /favorites/ids` | Only the ids, to show which hearts are filled |
| `PUT /favorites/:propertyId` | Save (saving twice is fine) |
| `DELETE /favorites/:propertyId` | Unsave |

`property` is `null` while a listing is not public (rented, archived, back in review): show "no longer available".

### Photos

Every listing includes `photos: [{ id, url, position }]` in display order; `photos[0]` is the cover. Use `url`
directly in an `<img>`. To upload, send the file itself as the body (no `FormData`), one request per photo:

```ts
await fetch(`${API}/properties/${id}/photos`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': file.type },
  body: file, // File from <input type="file">
});
```

- JPEG, PNG or WebP, max 5 MB and 50 megapixels each, max 10 per listing.
- To protect memory, photos are processed one at a time and up to 20 wait. Beyond that the answer is
  `503 SERVER_BUSY`: try again after a moment.
- The backend turns photos upright, resizes them to max 1920 px, converts them to WebP and removes metadata
  (phones store GPS coordinates inside photos).
- **Adding or deleting a photo of an approved listing sends it back to review**; reordering does not.
- Files are in the public Supabase Storage bucket `property-images`: anyone with a photo's URL can view it, and
  only the backend can upload or delete. Requires the `20261223000000_property_photos.sql` migration.

Lists use `{ data: [...], pagination: { page, pageSize, total, totalPages } }` (max `pageSize` 50).

## Inquiries (contacting an owner)

| Endpoint | Auth | Purpose |
| --- | --- | --- |
| `GET /properties/:id/contact` | logged in | Owner's name, phone and verification (approved listings only) |
| `POST /properties/:id/inquiries` | renter | Send a message to the owner: `{ message }` |
| `GET /inquiries/sent` | renter | My inquiries (`?status=`) |
| `GET /inquiries/received` | owner | Inquiries about my listings (`?status=new`, `?propertyId=`) |
| `PATCH /inquiries/:id/status` | owner | `{ status: "read" \| "closed" }` |

- The owner's phone is never part of the public listing. Limit: 30 contact requests per hour per user,
  and 100 per hour per IP address.
- One open inquiry per renter and listing, max 20 per hour. After the owner closes it, the renter can write again.
- **The owner sees the renter's name and phone (or the email when there is no phone)**, so they can answer. The
  frontend should say so next to the send button. There is no chat.

## Reports (scam protection)

`POST /properties/:id/reports` with `{ reason, details? }`; any logged-in user except the listing's owner.
Reasons: `scam`, `fake_photos`, `wrong_price`, `not_available`, `duplicate`, `other` (needs `details`).

- One open report per user and listing, max 20 per hour. The owner is not told who reported.
- Listings that were public before can still be reported after the owner hides them.
- Admins handle reports with the `/admin/reports` endpoints below.

Inquiries and reports require the `20261225000000_inquiries_reports.sql` migration.

## Admin

All `/admin` endpoints need an admin's token; everyone else gets `403`. They are meant for the dashboard.

| Endpoint | Purpose |
| --- | --- |
| `GET /admin/overview` | Counts: `pendingPropertyCount`, `activePropertyCount`, `userCount`, `openReportCount` |
| `GET /admin/properties` | Listings in any status: `search`, `status`, `propertyType`, `cityId`, `ownerId`, `sortBy`, `sortDirection`, `page`, `pageSize`. `?status=pending_review` is the review queue, longest waiting first |
| `GET /admin/properties/:id` | Listing + `submittedAt`, `reviewedAt`, `reviewedBy` |
| `POST /admin/properties/:id/approve` | Make public: `{ updatedAt }` |
| `POST /admin/properties/:id/reject` | Reject a pending listing or take down an approved one: `{ reason }` |
| `GET /admin/users` | Directory: `search` (name, email, phone), `role`, `verification`, `account` (`active`, `removed`, `all`) |
| `GET /admin/users/:id` | One user |
| `PUT /admin/users/:id/verification` | Verify an owner: `{ isVerified }` |
| `POST /admin/users/:id/remove` | Remove permanently: `{ reason }` |
| `GET /admin/reports` | Reports, newest first: `search` (details, listing title), `reason`, `status`, `propertyId`, `sortDirection`. `?status=open` is the queue |
| `GET /admin/reports/:id` | One report |
| `PATCH /admin/reports/:id/status` | `{ status, note? }`; a note only with `resolved` or `dismissed`. Does not change the listing itself |

- **Approve sends back the listing's `updatedAt`.** If the owner changed the listing after the admin opened it, the
  answer is `409 LISTING_CHANGED`: reload and review again. Nobody can swap details right before approval.
- **Removing an account cannot be undone.** The user is locked out immediately, their listings are archived and
  the email and phone can't be used again. Admin accounts can't be removed through the API.
- Requires the `20261223100000_admin_module.sql` migration.

Nobody can register as an admin. To create the first one, register normally, then run this in the Supabase SQL editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

## Security

| Protection | Details |
| --- | --- |
| Rate limits per IP | Whole API: 600 / 5 min. Login, register, forgot and reset password: 20 / 15 min. Owner contact: 100 / hour |
| Rate limits per user | Owner contact 30, inquiries 20, reports 20, new listings 30, photo uploads 100, profile edits 20, password changes 10 (per hour) |
| Phone numbers | `0911223344`, `251911223344` and `+251 911 22 33 44` are the same number and saved as `+251911223344`, so a removed user can't return with another spelling |
| Caching | Responses for logged-in users and `/auth` are sent with `Cache-Control: no-store` |
| Logs | One line per request with `requestId`, status, time and user id. Never bodies, query strings, passwords, tokens, emails or phones |

- Every response has an `X-Request-Id` header. Ask a user for it to find their request in the logs.
- Over a limit, the answer is `429 TOO_MANY_REQUESTS` with a `Retry-After` header (seconds).
- Limits are counted in memory. Running more than one server needs a shared store (for example Redis).

**When deploying:**

1. Set `TRUST_PROXY` to the number of proxies in front of the server (it differs per host). With `0` every visitor
   shares one limit; too high lets visitors fake their address. [DEPLOYMENT.md](./DEPLOYMENT.md) shows how to check it.
2. Use a Supabase **secret key** (`sb_secret_...`) and turn on **IP address forwarding** in the Supabase Auth rate
   limit settings. Supabase allows about 30 sign-ups and password resets per 5 minutes per IP address, and without
   this it only sees the server's address, so all users share that limit.

## Deployment and demo data

[DEPLOYMENT.md](./DEPLOYMENT.md) explains how to put the backend online on Render ([`render.yaml`](./render.yaml)).

- In production the server **refuses to start** when a Supabase setting is missing or wrong, so a bad deployment never
  replaces a working one.
- When the host stops the server, it finishes open requests first (up to 25 seconds).

`npm run demo:seed` fills the Supabase project in `.env` with 2 owners, 1 renter and 12 listings in every review state,
with drawn pictures, an inquiry and a report. Set `DEMO_PASSWORD` first; at least one admin must exist (see Admin).
`npm run demo:remove` deletes the demo accounts and everything they own, and nothing else. Do not use it on the real
production database.

## Folder structure (modules)

```
src/
├── modules/                 # one folder per feature
│   ├── index.ts             # mounts every module under /api/v1
│   ├── auth/                 # register, login, refresh, logout, me
│   ├── cities/
│   ├── favorites/            # saved listings
│   ├── properties/           # listings: owner management, public search, compare
│   ├── photos/               # listing photos (Supabase Storage)
│   ├── inquiries/            # renter → owner messages, owner contact
│   ├── reports/              # suspicious listings + admin handling
│   ├── admin/                # review queue, users, overview (admin only)
│   └── health/
│       ├── health.routes.ts      # URLs + middleware
│       ├── health.controller.ts  # reads request, sends response
│       ├── health.service.ts     # business logic
│       ├── *.repository.ts       # database queries (modules that use the DB)
│       ├── health.schemas.ts     # zod schemas (validation + Swagger)
│       ├── health.docs.ts        # Swagger path registration
│       └── index.ts              # module entry point
├── shared/                  # code used by all modules
│   ├── auth/                     # requireAuth, requireRole, profile lookup
│   ├── db/                       # database errors -> API errors, count helpers
│   ├── http/pagination.ts        # page/pageSize query + paginated responses
│   ├── errors/AppError.ts        # throw AppError.notFound(), .forbidden(), ...
│   ├── logger.ts, phone.ts       # logging, one spelling per phone number
│   └── middleware/               # errorHandler, validate (zod), rate limits, request log
├── docs/                    # OpenAPI registry + Swagger UI
├── scripts/demo/            # demo data (npm run demo:seed / demo:remove)
├── config/                  # env, configuration check, Supabase client
├── app.ts                   # Express app
└── index.ts                 # starts the server
```

### Adding a module

1. Create `src/modules/<name>/` following the `health` module.
2. Define request/response schemas with zod in `<name>.schemas.ts`.
3. Put database queries in `<name>.repository.ts` and business rules in `<name>.service.ts`.
4. Use them in routes with `validate({ body, query, params })` — parsed data is on `req.validated`.
5. Register the same schemas in `<name>.docs.ts` with `registry.registerPath(...)` so Swagger stays in sync.
6. Mount the router in `src/modules/index.ts`.

## Continuous integration

[`.github/workflows/backend-ci.yml`](../.github/workflows/backend-ci.yml) runs on every pull request to
`staging`/`main` that touches `backend/` (and on pushes to those branches):
`npm ci` → `npm run typecheck` → `npm test` → `npm run build`.

A PR should only be merged when the **Backend CI** check is green. Tests use an in-memory Supabase fake, so CI
needs no secrets. Run the same checks locally before pushing:

```bash
npm run typecheck && npm test && npm run build
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start with reload (tsx watch) |
| `npm run build` / `npm start` | Compile to `dist/` / run compiled server |
| `npm run typecheck` | Type-check without emitting |
| `npm test` | Run tests (vitest + supertest) |
| `npm run demo:seed` / `npm run demo:remove` | Add / delete demo accounts and listings |

## Status

🚧 Early development. Keep the implementation clean and modular.
