# Deploying the backend (Render)

Puts the backend online at an address like `https://dwello-backend.onrender.com`, so the frontend and dashboard can use
it. [`render.yaml`](./render.yaml) contains the settings. Secrets are entered in Render, never in the repository.

## Before you start

- All files in [`supabase/migrations`](./supabase/migrations) are applied to the Supabase project.
- The `staging` branch of the repository you deploy from is up to date (on a fork: **Sync fork**).
- You have the Supabase URL, publishable (anon) key and secret (service role) key.

## 1. Create the service

1. Sign in at [render.com](https://render.com) with GitHub and give it access to the repository.
2. **New → Blueprint**, choose the repository and the branch `staging`.
3. Set **Blueprint Path** to `backend/render.yaml`.
4. Fill in the values Render asks for:

   | Variable | Value |
   | --- | --- |
   | `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `SUPABASE_ANON_KEY` | publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | secret key (`sb_secret_...`) |
   | `CORS_ORIGINS` | Addresses of the frontend and dashboard, separated by commas. For local development: `http://localhost:5173,http://localhost:5174` |

5. Deploy, then open `https://<your-service>.onrender.com/api/v1/health`. It should show `"status":"ok"`.

If the deployment fails, the log says which setting is missing or wrong.

**Swagger** is at `/api/docs`: user `dwello`, password in Render under **Environment → `API_DOCS_PASSWORD`**.

## 2. Check `TRUST_PROXY`

Rate limits need the visitor's real IP address. Render does not document how many proxies it uses; `3` is what others
measured, so check it once (PowerShell):

```powershell
curl.exe -4 -s -D - -o NUL https://<your-service>.onrender.com/api/v1/health
curl.exe -4 -s -D - -o NUL -H "X-Forwarded-For: 1.2.3.4" https://<your-service>.onrender.com/api/v1/health
```

Look at `r=` (requests left) in the `RateLimit` header.

| What you see | Meaning |
| --- | --- |
| The second command continues counting down | Good: a faked address is ignored |
| The second command jumps back to `r=599` | Too high: lower `TRUST_PROXY` |
| From another network (phone hotspot), the count continues instead of starting at `r=599` | Too low: raise `TRUST_PROXY` |

Change the number in `render.yaml`, not only in the dashboard: the file wins at the next sync.

## 3. Supabase settings

- **Authentication → Rate Limits:** turn on **IP address forwarding**, so its login limits count per visitor.
- Password reset emails: see "Password reset emails" in the [README](./README.md).

## 4. Connect the frontend and dashboard

Set `VITE_API_BASE_URL=https://<your-service>.onrender.com/api/v1` in both, and add their addresses to `CORS_ORIGINS`.

## 5. Demo data (optional)

On your computer, with the same Supabase project in `backend/.env` and a `DEMO_PASSWORD`:

```bash
npm run demo:seed
```

## Good to know

- **The free plan sleeps** after 15 minutes without visitors; the next request takes about a minute. Open the health
  page a few minutes before a presentation.
- It has 512 MB of memory and is meant for testing, not for real users.
- Every merge into the deployed branch that changes `backend/` is deployed automatically. Apply new migrations first.
- To undo a bad deployment, use **Rollback** in Render's deploy history. Migrations are not undone.
