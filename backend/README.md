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
  Enabled by default outside production; control with `API_DOCS_ENABLED`.
- Every error uses one shape: `{ "error": { "code": "NOT_FOUND", "message": "...", "details": ... } }`

## Folder structure (modules)

```
src/
├── modules/                 # one folder per feature
│   ├── index.ts             # mounts every module under /api/v1
│   └── health/
│       ├── health.routes.ts      # URLs + middleware
│       ├── health.controller.ts  # reads request, sends response
│       ├── health.service.ts     # business logic / Supabase queries
│       ├── health.schemas.ts     # zod schemas (validation + Swagger)
│       ├── health.docs.ts        # Swagger path registration
│       └── index.ts              # module entry point
├── shared/                  # code used by all modules
│   ├── errors/AppError.ts        # throw AppError.notFound(), .forbidden(), ...
│   └── middleware/               # errorHandler, validate (zod)
├── docs/                    # OpenAPI registry + Swagger UI
├── config/                  # env, Supabase client
├── app.ts                   # Express app
└── index.ts                 # starts the server
```

### Adding a module

1. Create `src/modules/<name>/` following the `health` module.
2. Define request/response schemas with zod in `<name>.schemas.ts`.
3. Use them in routes with `validate({ body, query, params })` — parsed data is on `req.validated`.
4. Register the same schemas in `<name>.docs.ts` with `registry.registerPath(...)` so Swagger stays in sync.
5. Mount the router in `src/modules/index.ts`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start with reload (tsx watch) |
| `npm run build` / `npm start` | Compile to `dist/` / run compiled server |
| `npm run typecheck` | Type-check without emitting |
| `npm test` | Run tests (vitest + supertest) |

## Status

🚧 Early development. Keep the implementation clean and modular.
