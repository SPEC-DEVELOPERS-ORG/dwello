# Dwello Admin Dashboard — Page Specifications

These specifications describe the initial **mock-only** dashboard. Mock actions update shared in-memory data and never call the live backend. For visual direction and shared UI conventions, see [04-ui-ux-planning.md](04-ui-ux-planning.md); for data ownership and service boundaries, see [03-technical-architecture.md](03-technical-architecture.md). Existing API details are in [01-project-audit.md](01-project-audit.md).

## Navigation and shared conventions

| Navigation item | Destination | Purpose |
| --- | --- | --- |
| Overview | `/overview` | Operational attention queue and derived marketplace summary |
| Properties | `/properties` | All-status listing workspace; includes a pending-review filter |
| Users | `/users` | Basic user directory and read-only detail |
| Reports | `/reports` | Basic report workspace and detail |

Individual property review is a focused detail-panel experience opened from Properties, not a separate top-level navigation item. Keep the table mounted behind detail panels so closing one returns to the same filter, sort, scroll position, and result set. Use the same shared table, badge, dialog, feedback, and loading/empty/error patterns across pages; keep feature-only components inside their feature directories.

The shell displays a persistent **Demo mode** indicator explaining that records and admin actions are simulated and do not affect the live Dwello platform. All pages use the one shared mock state described below. Do not display fictional records as live data.

**Implementation order:** shared shell/navigation first, then Overview, Properties workspace and review, Users, and Reports. This order reflects the five-hour scope; Reports remains a basic structure if time is tight.

### Shared mock entities and minimum fields

Use one small set of fictional, typed records in the shared in-memory source. Do not duplicate records, derived counts, or owner/reporter details inside pages.

| Entity | Minimum fields for the initial UI | Relationships |
| --- | --- | --- |
| Property | `id`, `title`, `propertyType`, `city`/location, `monthlyRent`, `currency`, `status`, `createdAt`, `updatedAt`, `rejectionReason`, `ownerId`; detail-only description, rooms/area, furnished/amenities, and availability where useful | `ownerId` references a mock User. Resolve owner name and verification from that user rather than copying profile data. Optional `submittedAt` is mock-only; the backend has no dedicated submission timestamp. |
| User | `id`, `fullName`, `email`, `phone`, `role`, `createdAt`, `isVerified` for owners | A user may own Properties or report a Property. Use stable IDs; do not include account-removal actions. |
| Report | `id`, `propertyId`, nullable `reporterId`, `reason`, optional `details`, `status`, `createdAt` | `propertyId` references a mock Property; non-null `reporterId` references a mock User. Resolve linked display details instead of duplicating them. |

Overview totals, queues, and recent demo activity are derived from these same entities. Mock actions update the shared in-memory state once so every page shows the same result; the state resets on reload. Do not use `localStorage` or imply durable/backend persistence.

Include a compact fixture set with:

- At least one Property in each actual status: `draft`, `pending_review`, `active`, `rented`, `rejected`, `archived`; include two `pending_review` records so a queue and decision flow are useful.
- All actual roles: `renter`, `owner`, `admin`; include both verified and unverified owners to demonstrate the read-only verification display.
- Reports covering each actual reason (`scam`, `fake_photos`, `wrong_price`, `not_available`, `duplicate`, `other`) and status (`open`, `reviewing`, `resolved`, `dismissed`), including a null reporter.
- Enough variation in property type, location, owner, and searchable text for filters to return both matches and no matches.

An empty dataset state must also be renderable when the shared source contains no records; it need not be the default fixture. All fixtures and contact details are fictional.

## 1. Overview — Priority 1

**Purpose and layout.** Show where administrators should act next, not just totals. Present concise counts for pending listings, active listings, users, and open reports; a prioritized pending-review list; an open-reports preview; and a small recent-submissions/review-actions section. Order pending work by oldest mock `submittedAt` first when available. Link each item to its corresponding filtered workspace or detail panel.

**Minimum page data.** Derive status/user/report counts and queue rows from shared Property, User, and Report records. Recent activity may use fixture dates and actions in the current demo session only; label it as demo activity, not an audit history.

**Interactions.** Click a pending listing to open its review panel; click a report to open its report detail; click a count/section to navigate to the matching workspace filter. No date-range selector, fabricated percentage, live refresh, or standalone analytics chart is required.

**Existing backend / future requirement.** The backend has no business-summary endpoint or activity log; `GET /health` is operational health only. A real overview would need approved summary/queue data and, for historical activity, an event/audit source. Do not infer real past actions from current records.

**Acceptance criteria**

- Counts equal the current shared mock records; updates to a Property or Report update the related Overview count and queue.
- Queue links open the correct workspace and preserve the selected record context.
- Recent actions are explicitly marked as demo-only; no UI implies live platform activity.
- Loading, empty, and error states use shared patterns; an error is not rendered as zero counts.

## 2. Properties workspace — Priority 2

**Purpose and layout.** Search and manage the listing inventory across statuses. Provide a search/filter row and a semantic table with title/location, property type, owner, monthly rent, status, and relevant date. The workspace is for finding and comparing records; the individual moderation decision happens in the separate review experience below.

**Minimum page data.** Shared Property fields: `id`, `title`, `propertyType`, location, `monthlyRent`, `currency`, `status`, `createdAt`/`updatedAt`, `ownerId`; derive owner name from User. Include only additional detail fields needed by the panel.

**Interactions and filters.** Search title, location, and resolved owner name. Filter by exact property status, type, and location; sort by an available mock date or rent. Keep the initial fixture small enough to omit pagination unless its size makes it useful. Clicking a row/title opens that property's detail/review panel. Closing the panel returns to the same table state and restores focus to the opener.

**Mock actions.** Only pending records expose review decisions, in the detail panel. Other statuses are inspect-only in this initial UI. After a successful mock decision, the workspace immediately shows the updated status and reason where applicable.

**Existing backend / future requirement.** `GET /properties` lists active public properties only; `GET /properties/mine` is owner-scoped; `GET /properties/:id` can show a non-active property to an admin token. There is no all-status admin listing/search endpoint. Future integration needs a protected admin inventory query with agreed filters and pagination behavior. See the audit for actual endpoint contracts.

**Acceptance criteria**

- Each status/type/location filter and text search returns the matching shared mock records; a no-match state offers a clear-filter action.
- The unfiltered workspace includes every seeded property status.
- Opening/closing detail preserves filters, sort, scroll position, and focus.
- A property decision updates this row and all other views using the shared source; no decision calls the backend.
- Distinguish “no properties exist” from “no properties match these filters.”

## 3. Individual Property Review — Priority 2, core workflow

**Purpose and layout.** Provide a focused inspection and decision surface for one property, separate in purpose from the inventory workspace. Use a shared right-side detail panel/drawer opened from a listing or Overview queue item; keep the workspace mounted behind it. Show property facts, description, owner display name and verification flag resolved from User, status, and rejection reason. Do not show owner contact details in this panel unless a future admin API explicitly provides them. Any property image is mock-only: the current API response contains no images.

**Interactions and deterministic mock behavior**

1. Only a Property whose status is `pending_review` can be approved or rejected. Other statuses show details but no review actions.
2. Confirm either decision before applying it.
3. **Approve:** set status to `active` and clear `rejectionReason`.
4. **Reject:** require a non-empty, trimmed reason; set status to `rejected` and save that reason.
5. Close via the close button or Escape; restore focus to the opener and retain the workspace's filters, sort, and scroll position. Use the same panel/confirmation patterns as other features.

These transitions are a mock demonstration of the modeled workflow, not a live operation. Do not imply an authenticated reviewer identity or persisted review history.

**Existing backend / future requirement.** Database constraints model admin review metadata and require a rejection reason; an admin token can read a non-active property by id. No review queue, approve, or reject API exists, and the property response omits images/review history. Future backend work must define protected queue/detail and decision operations with reviewer metadata. See the audit for current capabilities.

**Acceptance criteria**

- Review actions appear only for `pending_review` records.
- Approve requires confirmation and changes the shared record to `active`, clearing its rejection reason.
- Reject requires confirmation and a non-empty trimmed reason; the shared record becomes `rejected` with that reason.
- Cancel/close leaves data unchanged. The change is reflected in Properties and Overview without reload.
- The persistent Demo mode indicator is visible; no backend request is made.

## 4. Users directory and detail — Priority 3

**Purpose and layout.** Provide a basic searchable directory and read-only profile detail; this is not an account administration console. Table columns: name, email, role, join date, and owner verification status where applicable. Open a user detail panel from the row, using the same preserve-and-return behavior as Property detail.

**Minimum page data.** Shared User fields: `id`, `fullName`, `email`, `phone`, `role`, `createdAt`, and owner-only `isVerified`. Derive the user's properties and reports from shared entity relationships; do not copy them into User fixtures.

**Interactions and filters.** Search name/email; filter by role (`renter`, `owner`, `admin`) and owner verification (`verified`, `unverified`). Detail opens from a row and closes by close button/Escape, returning to the same query/filter/scroll and restoring focus. Verification is read-only. Do not expose role changes, deletion, or account recovery.

**Existing backend / future requirement.** `GET /auth/me` returns only the current profile; no user-directory/admin detail API exists. Profile verification and roles are modeled, but deleted status is not in the public profile response. Future user search/detail access and personal-data visibility require protected admin API contracts.

**Acceptance criteria**

- Role and owner-verification filters and name/email search show only matching shared Users.
- Owner verification is displayed read-only; there is no verification mutation or account action.
- User detail shows related mock records resolved by ID and does not duplicate entity data.
- Closing detail retains the directory state and focus; empty dataset and no-match states are distinct.
- All details and actions remain demo-only.

## 5. Reports workspace and detail — Priority 4

**Purpose and layout.** Provide a basic workspace to find and inspect concerns associated with properties. Table columns: reason, linked property, report date, status, and reporter when present. Open a report detail panel from its row and show details plus linked Property/Reporter data resolved from the shared entities.

**Minimum page data.** Shared Report fields: `id`, `propertyId`, nullable `reporterId`, `reason`, optional `details`, `status`, and `createdAt`. Resolve linked listing and reporter labels from their referenced records. The initial page does not need a reviewer identity, resolution-note form, or fabricated history.

**Interactions and filters.** Search report details and linked property title; filter by actual report reason and status; sort newest first. For mock interaction, allow status to be set to any of the existing schema values: `open`, `reviewing`, `resolved`, `dismissed`. No transition ordering or mandatory resolution note is specified by the current backend or approved product requirements; do not add either. Update the one shared Report so Overview counts and this workspace stay consistent. Detail closes with the same focus/state preservation as other panels.

**Existing backend / future requirement.** The database defines report reasons, statuses, and resolution fields, but there is no reports API. Future backend work must define protected report list/detail and mutation contracts, including any transition or resolution-note rules before they are represented as real behavior.

**Acceptance criteria**

- Reason/status filters and search return only matching shared Reports; no-match offers a clear-filter action.
- A report with a null `reporterId` renders without a fabricated reporter.
- Selecting a status changes only that shared report and updates Overview counts; it does not imply a backend operation.
- Detail close preserves filters, sort, scroll position, and focus.
- Empty-data and no-filter-match states are distinct; loading/error states follow shared patterns.

## Future backend requirements (not initial UI scope)

The current backend has no admin property inventory/review operations, user directory, reports API, aggregate overview, or audit-event source. Property/user/report APIs must be designed and authorized before replacing mocks. No endpoint URLs or payloads are proposed here; consult `01-project-audit.md` for existing contracts. Do not implement analytics or administrative settings in the initial five-hour session.

## Unresolved product/API detail

The Overview's “time waiting for review” ordering needs a reliable submission timestamp. The database/API exposes creation/update timestamps but no dedicated submission timestamp. The mock may use a clearly identified fixture-only `submittedAt`; before real integration, decide whether to add a submission timestamp/event or use an explicitly agreed proxy.
