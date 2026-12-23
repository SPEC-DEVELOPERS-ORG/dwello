# Dwello Admin Dashboard — Five-Hour UI Roadmap

**Target:** A complete, navigable, responsive mock-data dashboard with working local interactions in **300 minutes**.

This is a dashboard-only UI task: no backend requests, real authentication, or changes to `backend/` or `frontend/`.

Use [05-page-specifications.md](05-page-specifications.md) for page behavior, [03-technical-architecture.md](03-technical-architecture.md) for shared data and component organization, and [04-ui-ux-planning.md](04-ui-ux-planning.md) for the visual direction.

## Dependency decision

The dashboard currently declares React and React DOM as runtime dependencies. Before implementation, inspect the existing `dashboard/package.json` and installed dependencies.

Install the following dependencies **inside `dashboard/` only**, if they are not already installed:

- `react-router-dom` — application routing.
- `zustand` — shared application/domain state.
- `lucide-react` — consistent icon system.

Run the following from the `dashboard/` directory:

```bash
npm install react-router-dom zustand lucide-react
```

Use shadcn/ui selectively for accessible, reusable interface primitives. Follow its current Vite and Tailwind 4 setup requirements and install only the supporting packages needed by the selected components.

Do not install dependencies at the repository root or modify frontend dependencies.

Retain the existing React, TypeScript, Vite, and Tailwind setup. Do not upgrade existing major versions or replace the current build configuration unnecessarily.

No dependency should be installed outside the dashboard project as part of this task.

## Implementation stages

| Stage | Time | Work and completion criteria | Depends on |
| --- | ---: | --- | --- |
| 1. Confirm scope and prepare dashboard | 20 min | Confirm the agreed page order and mock-only boundary. Inspect the dashboard package manifest and existing source structure. Install `react-router-dom`, `zustand`, and `lucide-react` inside `dashboard/` if missing. Prepare selective shadcn/ui usage if needed. Keep the existing React/TypeScript/Vite/Tailwind setup. **Complete when** the required dependencies are available, the existing project setup is understood, and no backend/auth integration is in scope. | Approved planning documents |
| 2. Types, mock data, services, and Zustand store | 30 min | Define shared Property, User, and Report types and fictional seed records with stable relationships. Keep canonical seed fixtures in `services/mocks/admin.ts`. Create the `services/admin.ts` facade and mock operations. Implement `stores/admin-store.ts` as the single mutable source of shared in-memory domain state. Initialize the store from shared fixtures and expose typed actions for mock operations. Use selectors for component subscriptions. Derive Overview summaries from shared records. **Complete when** all page fixtures reference the same entities, statuses match documented domain values, and store/service responsibilities are clearly separated without duplicate mutable data. | Stage 1; `05-page-specifications.md`; `03-technical-architecture.md` |
| 3. Shared shell and navigation | 35 min | Build the sidebar, header, main content container, navigation configuration, consistent page spacing, and persistent Demo Mode indicator. Make the shell responsive at a basic level. Replace the scaffold's startup health check; do not request backend data. **Complete when** every planned route can render inside the shared shell and demo-only behavior is clear. | Stages 1–2 |
| 4. Routes and required shared UI patterns | 25 min | Wire Overview, Properties, Users, and Reports routes. Create only the shared primitives needed by those pages: button, badge, card, input, table, detail dialog/panel, feedback, and loading/empty/error states. Use shadcn/ui selectively where it improves accessibility and consistency. **Complete when** pages share these patterns and no feature duplicates an existing shared control. Avoid building a generic component framework. | Stage 3 |
| 5. Operational Overview | 35 min | Derive counts, pending-review work, open reports, and recent demo activity from shared mock data. Link queue items to relevant workspaces/details. Use Zustand selectors rather than maintaining separate page-level copies of domain data. **Complete when** mock property/report updates change the relevant Overview values and no activity is presented as real audit history. | Stages 2–4 |
| 6. Visual quality checkpoint | 15 min | Immediately after the shell and Overview are in place, inspect typography, spacing, colors, table styling, responsive behavior, and consistency against `04-ui-ux-planning.md`. Check desktop and narrow widths; fix obvious visual drift before building the remaining pages. **Complete when** the shared shell, Overview, and sample table use a consistent visual system and remain usable at both widths. | Stages 3–5 |
| 7. Properties workspace and review — highest-priority feature | 65 min | Implement in this order: **(a)** table and working search/status/type/location filters; **(b)** property detail/review panel that preserves workspace state; **(c)** confirmed approval of `pending_review` → `active`; **(d)** confirmed rejection requiring a non-empty trimmed reason and setting `pending_review` → `rejected`; **(e)** shared Zustand state updates reflected in the workspace and Overview. Other statuses are inspect-only. Use store actions and the service facade for operations rather than directly mutating data in components. **Complete when** the core review flow and cross-page consistency acceptance criteria in `05-page-specifications.md` pass. | Stages 2–6 |
| 8. Users and Reports — basic structures | 35 min | Build the searchable/filterable Users directory and detail panel with owner verification read-only. Build the Reports workspace and detail panel, with mock-only status selection among the documented report statuses. Reuse shared table, panel, badges, and feedback. Use shared records and relationships through the Zustand store. **Complete when** relationships resolve from shared IDs, filters work, and closing a panel preserves the list state. | Stages 2–4, 7 |
| 9. Responsive behavior and accessibility | 25 min | Verify sidebar/menu, tables/panels, keyboard operation, focus restoration, dialog behavior, labels, contrast, and non-color status indicators across desktop and narrow widths. Verify shared components remain accessible when reused across features. **Complete when** core workflows are usable without hover and remain operable by keyboard at narrow widths. | Stages 3–8 |
| 10. Build verification and cleanup | 15 min | From `dashboard/`, run `npm run typecheck` and `npm run build`; manually smoke-test navigation and mock property/report actions. Verify state consistency across pages, inspect the final diff, and remove unused imports or temporary code. **Complete when** both commands pass, mock interactions make no backend requests, and only intended dashboard files changed. | Stages 1–9 |
| **Total** | **300 min** | | |

## Execution order and guardrails

```text
Router + Zustand + icon setup
                 ↓
Shared types + fixtures + service facade + Zustand store
                 ↓
Shell + navigation
                 ↓
Routes + shared UI patterns
                 ↓
Overview
                 ↓
Visual checkpoint
                 ↓
Properties workspace + review (first priority)
                 ↓
Users + Reports
                 ↓
Responsive behavior + accessibility
                 ↓
Typecheck + production build + final cleanup
```

### Architecture and implementation guardrails

- Keep every mock read and action local. Do not call the health endpoint or any other backend API. Do not implement authentication or imply that the demo profile is signed in.
- Use Zustand for shared in-memory domain state. Keep component-specific UI state local to React components.
- Keep canonical seed fixtures in `services/mocks/admin.ts`.
- Keep the Zustand store as the single mutable source of shared records. Do not create independent mutable property, user, or report arrays in individual pages or the mock service.
- Keep the service facade responsible for exposing mock operations. Store actions should call the service and apply successful results to shared state.
- Do not make the mock service import the Zustand store. Avoid circular dependencies.
- Use typed Zustand state/actions and selective selectors. Avoid unnecessary global state subscriptions.
- Do not add persistence middleware or localStorage for mock administrative changes. Reloading should reset the demo data.
- Limit reusable UI work to patterns required by the approved page specifications. Use shadcn/ui selectively and keep feature-specific components within their feature. Do not build a general-purpose component framework.
- Keep loading, empty, and error states explicit. Do not silently replace failed operations with empty data or success-shaped responses.
- Do not add analytics, settings, or other features outside the approved page scope.
- Do not introduce TanStack Query, React Hook Form, Zod, or Recharts without an actual requirement that justifies them.
- Preserve the full responsive/accessibility and build-verification stages.
- If time runs short, reduce secondary Users and Reports interactions first; do not compromise the Properties table, detail, approve/reject flow, shared updates, visual checkpoint, or verification.
- Keep unrelated worktree changes intact. Make no edits outside `dashboard/`.

## Execution approach

Implement incrementally rather than asking Copilot Agent to build the entire dashboard in one pass.

For each major stage:

1. Give Copilot Agent the relevant architecture and page-specification documents.
2. Ask it to implement only the current stage.
3. Review the changed files and run the relevant checks.
4. Fix issues before proceeding to the next stage.
5. Keep changes organized into meaningful Git commits.

The goal is a polished, maintainable dashboard that demonstrates sound engineering decisions while remaining achievable within the five-hour implementation window.

backend end poins needed
GET    /api/v1/admin/overview

GET    /api/v1/admin/properties
GET    /api/v1/admin/properties/:id
POST   /api/v1/admin/properties/:id/approve
POST   /api/v1/admin/properties/:id/reject

GET    /api/v1/admin/users
GET    /api/v1/admin/users/:id

GET    /api/v1/admin/reports
GET    /api/v1/admin/reports/:id
PATCH  /api/v1/admin/reports/:id/status