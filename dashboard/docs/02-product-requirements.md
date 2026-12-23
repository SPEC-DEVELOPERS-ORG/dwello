# Dwello Admin Dashboard — Product Requirements

## Purpose and scope

The dashboard should help authorized Dwello staff keep rental listings trustworthy and the marketplace usable. The initial UI is mock-data only; actions are demonstrations and must not call the backend or suggest that changes persist remotely.

The observed backend already models listing statuses and review metadata, owner verification, users, and reports. It does **not** currently expose admin APIs for listing management, review decisions, user management, report triage, or aggregate dashboard data. Existing capabilities and missing backend requirements are distinguished below.

**Out of initial scope:** real authentication/backend integration, destructive account operations, financial/payment administration, messaging, analytics dashboards, and administrative settings. No payments or booking workflows were found in the inspected product code.

## Initial dashboard capabilities

| Priority / capability | Problem solved and administrator tasks | Information required | Existing backend support | Future backend requirements |
| --- | --- | --- | --- | --- |
| **Essential — Operational Overview** | Identify work requiring attention and recent marketplace activity, not just totals. Show a prioritized pending-review queue (including how long items have waited), open reports, recent property submissions and review outcomes, and concise counts. Provide direct links into the relevant listing, review, user, or report record. | Shared property and report records/statuses, submitted/updated dates, user summaries, and recent mock status changes. | Property statuses and timestamps and report records are modeled. There is no admin queue, report API, activity/audit log, or business-statistics endpoint. `GET /health` is service health only. | Protected overview/queue APIs with agreed sort/priority rules and summary metrics. A real activity feed requires an event/audit source; do not infer historical actions from current records. |
| **Essential — Property Management workspace** | Give administrators a searchable inventory workspace to find and compare listings across statuses and open an individual listing for inspection. This is the listing-management surface, not the review decision itself. | Listing title/type/location/rent, owner summary, status, relevant dates, and filters/pagination. | `GET /properties` returns active public listings only. `GET /properties/mine` is owner-scoped. No all-status admin listing/search endpoint exists. | Protected paginated admin listing/search endpoint covering permitted statuses, plus agreed filters and visibility rules. |
| **Essential — Individual Property Review** | Provide a focused review experience for one submission: inspect listing details and owner context, then approve or reject with a reason. Keep this distinct from browsing/filtering the entire property workspace. | Full listing details, owner profile/verification flag, review status/history, rejection reason, and images if the decision process needs them. | The database has moderation fields and constraints; an admin token can read a non-active listing by id. There is no admin review queue or approve/reject endpoint. Property responses currently omit image records and review history. | Protected queue/detail API and approve/reject mutations with reviewer metadata and required rejection reason. Define allowed transitions and whether edits/return-to-owner are supported; expose image/review data if required. |
| **Essential — User Management (basic structure)** | Let staff find and inspect renter, owner, and admin profiles and understand their relationship to listings. The initial UI is a basic directory/detail view, not a user-control console. | Profile id/name/email/phone/role/join date, owner verification flag, and related listing summaries where available. | Roles and profile fields exist. `GET /auth/me` returns only the authenticated profile; there is no user directory or admin profile endpoint. Deleted state is stored but not part of the returned profile shape. | Protected paginated user search/detail endpoints with explicit rules for personal data and deleted-account visibility. Role changes and account removal need separate product approval and API design. |
| **Essential — Report Management (basic structure)** | Give staff a basic place to find and inspect user-submitted concerns about a listing. Initial functionality may be limited to filters, detail, and mock-only status changes. | Report reason/details/status/date, linked property, reporter when present, and resolution information. | `reports` table defines the reasons (`scam`, `fake_photos`, `wrong_price`, `not_available`, `duplicate`, `other`) and statuses (`open`, `reviewing`, `resolved`, `dismissed`); no report routes/API exist. | Protected report queue/detail and status/resolution endpoints; agree on transition rules, required resolution notes, and retention. |
| **Read-only — Owner verification visibility** | Help staff understand the existing verification indicator while inspecting a user or property. Do not offer verification/revocation actions in the initial dashboard. | Owner profile and current verification boolean/timestamp. | `is_verified` and `verified_at` exist; some API responses expose `isVerified`. No verification evidence model, decision history, or mutation endpoint exists. | Only if a verification workflow is later required: decide evidence, privacy/retention, policy, permissions, and audit needs before adding endpoints or UI actions. |

“Essential” describes the proposed initial dashboard structure and does not mean the current backend supports the capability. Every backend gap above is future work, not part of the current UI-only phase.

## Consistent mock data and interactions

- Keep one shared, typed in-memory mock dataset/store for properties, users, and reports; do not create separate fixture copies per page.
- Link records by stable IDs: a property references its owner, a report references its property and optional reporter. Use fictional data and keep role, property-status, and report-status values consistent with the observed schema.
- Derive Overview counts, pending-work lists, and recent mock activity from the same records shown in the workspace pages. Do not hard-code summary numbers that can disagree with the tables.
- Mock actions update this shared state once. For example, approving/rejecting a property changes its status (and rejection reason) in both the review experience and workspace, and updates Overview queue counts; changing a report status updates both its queue and the Overview. Cross-page views should reflect the change without maintaining duplicate page-local data.
- Keep changes in memory and reset on reload. Clearly identify demo actions; do not call the backend, persist mock mutations to browser storage, or imply a real audit record exists.
- A mock “recent activity” list may be derived from fixture timestamps and actions performed during the current demo session. Label it as demo activity. The backend currently has no event/audit log, so this is not evidence of production marketplace history.

## Product and safety constraints

- Admin UI affordances are not authorization. Every future admin API must verify the authenticated backend profile's role.
- Rejection requires a reason in the database; collect one in the mock review flow.
- Database account deletion is a permanent soft-delete (no restore) and automatically archives some owner listings. Do not add user deactivation/deletion actions to this initial UI.
- Keep owner verification read-only. Do not simulate a completed verification decision or imply evidence was reviewed when no evidence model exists.
- Do not invent platform capabilities unsupported by the inspected product/backend.

## Initial implementation boundaries

The core initial workflow is **Property Management workspace → individual Property Review → return to the shared workspace/Overview with consistent updated mock state**. Include the Overview, workspace, individual review experience, basic Users page, and basic Reports page structures. Keep the first two property experiences and their mock interactions highest priority.

Analytics beyond simple counts/actionable queues, and administrative settings, are **not part of the initial implementation**. Consider them only if time remains after the core pages and responsive states are complete, and only when actual product requirements and meaningful data are agreed. Do not create generic analytics or settings pages to fill space.

