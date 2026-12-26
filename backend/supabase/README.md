# Dwello — Database (Supabase / Postgres)

SQL migrations live in [`migrations/`](./migrations). Apply them in filename order.

## Applying migrations

**Supabase CLI** (from `backend/`):

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

**Or manually:** paste the migration file into the Supabase Dashboard → SQL Editor and run it.

## Access model

All data access goes through the Express backend using the **service role key** (server-side only).
Row Level Security is **enabled on every table with no policies**, so the public anon key cannot read
or write tables directly. Authorization (who may edit which listing, admin-only actions) is enforced
in the backend.

## Tables

```
auth.users ──1:1── profiles ──1:N── properties ──1:N── property_images
                      │                 │
                      │                 ├──1:N── inquiries   (renter → listing)
                      │                 ├──1:N── reports     (anti-scam flags)
                      └─────────────────┴──N:M── favorites   (saved / compare)
cities ──1:N── properties
```

| Table | Purpose | Key points |
| --- | --- | --- |
| `cities` | Reference list of cities | Seeded (Addis Ababa, Jimma, Adama, …); keeps filters consistent |
| `profiles` | App user, 1:1 with `auth.users` | `role`: `renter` / `owner` / `admin`; `is_verified` for verified owners. Auto-created on sign-up; `admin` can't be self-assigned |
| `properties` | Rental listings | Rent in ETB/month, city + `sub_city` + `area`, optional lat/lng, bedrooms/bathrooms, amenities. `status` drives moderation |
| `property_images` | Listing photos | Path in the public Storage bucket `property-images`; `position` 0 = cover photo; max 10 per listing. Written through SQL functions (`add_property_image`, `delete_property_image`, `reorder_property_images`) |
| `inquiries` | Renter messages to owner about a listing | Owner is found via the property. One open inquiry per renter per listing |
| `reports` | Users flag suspicious listings | One open report per user per listing; admin review fields |
| `favorites` | Saved listings (for compare) | Composite PK `(user_id, property_id)` |

## Listing lifecycle

```
draft ──submit──▶ pending_review ──approve──▶ active ──▶ rented / archived
                         │
                         └──reject (reason required)──▶ rejected ──edit & resubmit──▶ pending_review
```

Only `active` listings appear in public search (partial indexes cover this query).

## Team decisions (enforced in the database)

**1. Accounts are soft-deleted, never removed.**
- Removing or banning a user sets `profiles.deleted_at` (+ `deletion_reason`). It can never be undone.
- Their listings are archived automatically and can't be resubmitted.
- Hard deletes are blocked (`on delete restrict`), so listings and the reports on them stay as evidence.
- They can't come back: the email stays taken in `auth.users`, and sign-up with the same phone
  number is rejected. Each phone number can belong to only one account.
- The backend must also ban the user in Supabase Auth (`auth.admin.updateUserById(id, { ban_duration })`)
  so they cannot log in.

- Phone numbers are saved in one spelling (`+251911223344`) by a trigger, so `0911223344` counts as the same number.

**2. Sub-cities are free text** (`properties.sub_city`) for now.

**3. Every listing needs admin approval.**
- A listing can only become `active` or `rejected` when `reviewed_by` is an admin and `reviewed_at` is set.
- Rejections require a `rejection_reason`; `active` requires `published_at`.
- Owners cannot approve their own listings, even through a direct database write.
- Admins are promoted manually (`update profiles set role = 'admin' ...`); nobody can sign up as admin.

**4. Changing an approved listing sends it back to review.**
- Price, deposit, location and type: handled in the backend (properties module).
- Adding or deleting photos: handled by a database trigger. Reordering photos does not need a new review.
- Any change to a listing that is waiting for review updates `updated_at`; the backend only approves the exact version
  the admin saw.

## Admin support

- `properties.submitted_at`: last time the listing was sent to review (set by a trigger, used to order the queue).
- `profiles.verified_by` / `deleted_by`: the admin who verified or removed the account.
- `admin_users` (view): profiles + email from `auth.users`. Personal data, so only the service role can read it.
- `admin_search_text(properties)`: text searched by the admin listing search.
