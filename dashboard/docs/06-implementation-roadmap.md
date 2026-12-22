# Dwello Admin Dashboard — Five-Hour UI Roadmap

**Target:** A complete, navigable, responsive mock-data dashboard with working local interactions in **300 minutes**. This is a dashboard-only UI task: no backend requests, real authentication, or changes to `backend/` or `frontend/`. Use [05-page-specifications.md](05-page-specifications.md) for page behavior and [03-technical-architecture.md](03-technical-architecture.md) for shared data and component organization.

## Dependency decision

The dashboard currently declares only `react` and `react-dom` as runtime dependencies; `react-router-dom` is **not installed** in `dashboard` (confirmed from its package manifest and installed dependency list). Before implementation, install it **in the dashboard project only** by running `npm install react-router-dom` from `dashboard/`. Do not install it at the repository root or modify the frontend dependencies. No dependency has been installed as part of this planning document.

## Implementation stages

| Stage | Time | Work and completion criteria | Depends on |
| --- | ---: | --- | --- |
| 1. Confirm scope and prepare dashboard | 15 min | Confirm the agreed page order and mock-only boundary. Install `react-router-dom` from `dashboard/` only. Keep the existing React/TypeScript/Vite/Tailwind setup. **Complete when** the router dependency is available in the dashboard and no backend/auth integration is in scope. | Approved planning documents |
| 2. Types and shared mock data | 25 min | Define the shared Property, User, and Report types and fictional seed records with stable relationships. Use the shared in-memory state for page data and mock actions; derive Overview summaries from those records. **Complete when** all page fixtures reference the same entities and statuses match the documented domain values. | Stage 1; `05-page-specifications.md` |
| 3. Shared shell and navigation | 35 min | Build the sidebar, header, main content container, navigation configuration, consistent page spacing, and persistent Demo mode indicator. Make the shell responsive at a basic level. Replace the scaffold's startup health check; do not request backend data. **Complete when** every planned route can render inside the shared shell and demo-only behavior is clear. | Stages 1–2 |
| 4. Routes and required shared UI patterns | 25 min | Wire Overview, Properties, Users, and Reports routes. Create only the shared primitives needed by those pages: button, badge, card, input, table, detail dialog/panel, feedback, and loading/empty/error states. **Complete when** pages share these patterns and no feature duplicates a shared control. Avoid a generic component library. | Stage 3 |
| 5. Operational Overview | 35 min | Derive counts, pending-review work, open reports, and recent demo activity from shared mock data; link queue items to their workspaces/details. **Complete when** mock property/report updates change the relevant Overview values and no activity is presented as real audit history. | Stages 2–4 |
| 6. Visual quality checkpoint | 15 min | Immediately after the shell and Overview are in place, inspect typography, spacing, colors, table styling, responsive behavior, and consistency against `04-ui-ux-planning.md`. Check desktop and narrow widths; fix obvious visual drift before building the remaining pages. **Complete when** the shared shell, Overview, and sample table use a consistent visual system and remain usable at both widths. | Stages 3–5 |
| 7. Properties workspace and review — highest-priority feature | 70 min | Implement in this order: **(a)** table and working search/status/type/location filters; **(b)** property detail/review panel that preserves workspace state; **(c)** confirmed approval of `pending_review` → `active`; **(d)** confirmed rejection requiring a non-empty trimmed reason and setting `pending_review` → `rejected`; **(e)** shared mock-state updates reflected in the workspace and Overview. Other statuses are inspect-only. **Complete when** the core review flow and cross-page consistency acceptance criteria in `05-page-specifications.md` pass. | Stages 2–6 |
| 8. Users and Reports — basic structures | 40 min | Build the searchable/filterable Users directory and detail panel with owner verification read-only. Build the Reports workspace and detail panel, with mock-only status selection among the documented report statuses. Reuse shared table, panel, badges, and feedback. **Complete when** relationships resolve from shared IDs, filters work, and closing a panel preserves the list state. | Stages 2–4, 7 |
| 9. Responsive behavior and accessibility | 25 min | Verify sidebar/menu, tables/panels, keyboard operation, focus restoration, dialog behavior, labels, contrast, and non-color status indicators across desktop and narrow widths. **Complete when** core workflows are usable without hover and remain operable by keyboard at narrow widths. | Stages 3–8 |
| 10. Build verification and cleanup | 15 min | From `dashboard/`, run `npm run typecheck` and `npm run build`; manually smoke-test navigation and mock property/report actions. Fix failures and inspect the final diff. **Complete when** both commands pass, mock interactions make no backend requests, and only intended dashboard files changed. | Stages 1–9 |
| **Total** | **300 min** |  |  |

## Execution order and guardrails

```text
Router setup → shared types/mock data → shell/navigation → routes/shared patterns
                                                    → Overview
                                                    → visual checkpoint
                                                    → Properties/review (first priority)
                                                    → Users and Reports
                                                    → responsive/accessibility → typecheck/build
```

- Keep every mock read and action local. Do not call the health endpoint or any other backend API. Do not implement authentication or imply that the demo profile is signed in.
- Keep the mock state in one shared in-memory source; reload resets changes. Do not add persistence or duplicate fixtures in page components.
- Limit reusable UI work to patterns required by the approved page specifications. Keep feature-specific components within their feature; do not build a general-purpose component framework.
- Do not add analytics, settings, or other features outside the approved page scope.
- Preserve the full responsive/accessibility and build-verification stages. If time runs short, reduce secondary Users and Reports interactions first; do not compromise the Properties table, detail, approve/reject flow, shared updates, visual checkpoint, or verification.
- Keep unrelated worktree changes intact. Make no edits outside `dashboard/`.
