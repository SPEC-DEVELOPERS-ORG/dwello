# Dwello Admin Dashboard — Technical Architecture

## Guiding constraints

- Keep `dashboard/` a standalone React application. Do not import frontend components at runtime or share its package installation.
- Keep the current implementation phase entirely local/mock. The API seam is preparation for later integration, not permission to call backend endpoints now.
- Favor the installed React, TypeScript, Vite, and Tailwind setup. Add dependencies only when they provide a clear benefit to the implementation.
- Keep backend authorization and domain rules authoritative when integration eventually begins.
- Use one shared application shell, one canonical mock-data source, and one predictable shared state architecture.
- Keep feature components focused on their responsibilities. Avoid unnecessary abstraction, duplicated data, and tightly coupled page logic.
- Structure the application so that mock implementations can eventually be replaced with real API operations without requiring a complete rewrite of the UI.

## Technology recommendations

| Concern | Recommendation | Reason |
| --- | --- | --- |
| React, TypeScript, Vite | Retain React 19, TypeScript 7 strict configuration, and Vite 8. | Already installed and configured. TypeScript provides stronger contracts across shared state, services, and components. |
| Styling | Retain Tailwind CSS 4 and its Vite plugin. | Already installed. Define dashboard-local theme tokens and reusable styling patterns. |
| UI component library | Use shadcn/ui selectively. | Provides accessible, customizable component foundations without forcing the dashboard into a rigid design system. Use only components that improve consistency or reduce implementation effort. |
| Routing | Use `react-router-dom` with a dashboard-local `BrowserRouter`. | Supports explicit routes, nested layouts, navigation, and URL-based filters. Do not hand-roll routing. |
| Client state | Use Zustand for shared application/domain state. | Properties, users, and reports are interconnected and need consistent updates across multiple pages. Zustand provides centralized state, typed actions, and selective subscriptions without unnecessary Context providers. |
| Local UI state | Use React `useState` and related hooks. | Search input values, filters, open dialogs, selected tabs, and sidebar visibility should remain local to the components that own them unless they genuinely need to be shared. |
| Server state | Do not add TanStack Query during the mock phase. | There is no live server data to cache. Reassess when real API integration introduces caching, pagination, refetching, or mutation invalidation requirements. |
| Forms and validation | Use controlled React fields and native HTML validation for the initial mock forms. | The current forms do not justify additional form dependencies. Keep domain validation explicit and consistent with documented backend rules. |
| Tables | Use semantic HTML tables with Tailwind styling. | Tables are central to the dashboard. Implement sorting, filtering, pagination, and row actions without introducing a heavy grid library. |
| Charts | Do not add a chart library for the initial implementation. | There is no meaningful analytics data or requirement for complex visualizations. Avoid decorative or fabricated analytics. |
| Icons | Use Lucide React. | Provides a consistent, lightweight icon system suitable for a professional admin interface. |
| API/service boundary | Use a dashboard-owned `services/admin.ts` facade backed by mock implementations. | Keeps data operations separate from page components and creates a clear replacement point for future API integration. |
| Authentication | Do not implement authentication, token storage, or protected-route behavior during this phase. | There is no agreed dashboard authentication flow. Future access must rely on a proper session design and backend-enforced administrator authorization. |

### Dependency approach

Use the following libraries where they are not already installed:

- `react-router-dom`
- `zustand`
- `lucide-react`
- shadcn/ui and the supporting packages required by the selected components

Do not add TanStack Query, React Hook Form, Zod, or Recharts during this phase unless an actual implementation requirement makes one necessary.

The goal is not to maximize the number of libraries. It is to use a small, dependable stack with clear responsibilities.

## Shared application shell and UI consistency

The shared application shell is the foundation for every routed page and should be implemented before individual page content.

It consists of:

- **Sidebar:** Dwello branding, navigation items, and active-route indication.
- **Header:** Current page context and a persistent Demo Mode indicator.
- **Main content container:** Consistent page width, spacing, heading hierarchy, and responsive behavior.
- **Navigation configuration:** One dashboard-owned module containing route paths, labels, and navigation metadata.

### Shared UI components

Create a small, reusable component system under `components/ui` using shadcn/ui selectively.

Shared components may include:

- Buttons
- Badges
- Cards
- Inputs
- Selects
- Dialogs
- Tables
- Dropdown menus
- Loading states
- Empty states
- Error states

Layout components belong in `components/layout`.

Feature-specific components should remain inside the feature that owns them.

Do not build custom versions of components that shadcn/ui already provides well. Customize the selected components to match Dwello's visual direction rather than accepting their default appearance without consideration.

### Demo Mode behavior

The Demo Mode indicator must clearly communicate that:

- Dashboard records are fictional/mock data.
- Administrative actions are simulated.
- Changes do not affect the live Dwello platform.
- Data resets when the application is reloaded.

All mock approval, rejection, and report-management behavior must go through the dashboard's shared state and mock service operations. It must never call the backend.

## Proposed folder structure

Keep the structure feature-oriented and avoid unnecessary nesting.

```text
dashboard/src/
├── app/
│   ├── App.tsx
│   └── navigation.ts
│
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   └── MainContent.tsx
│   │
│   └── ui/
│       ├── button.tsx
│       ├── badge.tsx
│       ├── card.tsx
│       ├── input.tsx
│       ├── dialog.tsx
│       └── ...
│
├── features/
│   ├── overview/
│   │   └── OverviewPage.tsx
│   │
│   ├── properties/
│   │   ├── PropertiesPage.tsx
│   │   ├── PropertyReviewPage.tsx
│   │   └── components/
│   │
│   ├── users/
│   │   ├── UsersPage.tsx
│   │   └── components/
│   │
│   └── reports/
│       ├── ReportsPage.tsx
│       └── components/
│
├── stores/
│   └── admin-store.ts
│
├── services/
│   ├── admin.ts
│   └── mocks/
│       └── admin.ts
│
├── types/
│   └── admin.ts
│
├── lib/
│   └── api.ts
│
├── index.css
└── main.tsx
```

### Folder responsibilities

- `app/`: Application entry composition, route setup, and navigation configuration.
- `components/layout/`: Shared dashboard shell and layout components.
- `components/ui/`: Reusable interface primitives.
- `features/`: Page-level functionality grouped by product area.
- `stores/`: Shared Zustand state and its typed actions.
- `services/`: Page-facing data operation facade and mock implementations.
- `types/`: Shared domain models and operation types.
- `lib/`: General dashboard utilities and future HTTP helper.

Create feature component folders only when a feature actually needs them. Do not create empty folders or split every small component into a separate file without a clear reason.

Shared domain types used by multiple pages belong in `types/admin.ts`. Feature-only view and component prop types can remain beside the feature that owns them.

## Data ownership and application state

### Zustand as the shared state layer

Use one Zustand store in `stores/admin-store.ts` for shared mock domain state.

The store owns the current in-memory records for:

- Properties
- Users
- Reports

It also exposes typed actions for operations that update those records.

The store must be the single mutable source of truth for shared domain data. Do not maintain separate property, user, or report arrays inside individual pages.

### Initial data and mock services

Keep the canonical fictional seed records in:

`services/mocks/admin.ts`

The initial seed data should contain realistic, internally consistent relationships:

- Each property references an existing mock owner by user ID.
- Each report references an existing mock property.
- Reports may reference a reporter when one exists, but must also support missing or deleted reporters.
- User roles and property/report statuses must follow the documented domain models.

The Zustand store initializes its state from these shared seed records.

The mock service should provide asynchronous operations and simulated outcomes. It should not maintain a second independent mutable copy of the domain data.

The store calls the service operations and applies successful results to its own state. This keeps the store as the canonical source while allowing the UI to exercise asynchronous loading and error behavior.

### Data flow

Use the following general flow:

```text
Page / Feature Component
        |
        v
Zustand Store Action
        |
        v
Admin Service Facade
        |
        v
Mock Service Implementation
        |
        v
Operation Result
        |
        v
Zustand Store Updates
        |
        v
Subscribed Components Re-render
```

Pages should access shared records through Zustand selectors and trigger changes through store actions.

Feature components should receive typed data and handlers through their owning page where appropriate. They should not import or mutate mock fixtures directly.

### State update consistency

All pages must reflect changes made through shared mock actions.

Examples:

- Approving a property updates its status in the Properties workspace and removes it from the pending review queue.
- Rejecting a property updates its status and stores the required rejection reason.
- Overview counts recalculate from the updated property records.
- Report status changes appear consistently in the Reports page and relevant Overview summaries.

Derive counts and summaries from the shared records. Do not maintain separate mock statistics that can become inconsistent.

### Zustand implementation guidelines

- Define explicit TypeScript interfaces for store state and actions.
- Use selectors to subscribe components to only the state they need.
- Keep domain mutations in clearly named store actions.
- Keep asynchronous operation handling predictable.
- Handle loading and error states explicitly where needed.
- Avoid putting temporary component UI state into the global store.
- Do not use persistence middleware or localStorage for mock administrative changes.
- Avoid unnecessary store splitting while the domain remains small enough for one well-organized store.

The store should remain readable and organized. Do not turn it into a general-purpose data framework.

## Service architecture

Keep feature-specific operations behind one dashboard-owned facade:

`services/admin.ts`

It should expose the operations required by the pages, such as:

- `getOverview`
- `listProperties`
- `getProperty`
- `approveProperty`
- `rejectProperty`
- `listUsers`
- `getUser`
- `listReports`
- `updateReportStatus`

Add or adjust operations only when required by the page specifications.

The facade should use the mock implementation during this phase.

The mock implementation should:

- Return typed results.
- Simulate asynchronous operations using promises.
- Provide predictable success and failure behavior.
- Avoid direct dependencies on React components.
- Avoid importing the Zustand store.
- Avoid maintaining a competing mutable copy of application records.

The store is responsible for applying successful operation results to shared state.

Do not introduce repositories, generic data-access frameworks, or unnecessary abstraction layers.

If `services/admin.ts` becomes difficult to navigate later, it can be separated into `properties.ts`, `users.ts`, `reports.ts`, and `overview.ts`. Preserve the same operation contracts so page components do not need to change simply because services are reorganized.

## Replacing mocks with the real API later

When backend contracts and administrator authorization are approved, replace the mock implementations behind `services/admin.ts` with typed HTTP operations.

The intended direction is:

```text
Page / Feature Component
        |
        v
Zustand Store
        |
        v
Admin Service Facade
        |
        v
Real Admin API
        |
        v
Backend
```

Keep page-facing operation contracts stable where practical.

Map backend DTOs to dashboard UI types at the service boundary when the backend response structure differs from the UI model.

Pages and feature components should not contain direct `fetch` calls or backend-specific request logic.

### Future API integration requirements

The current backend does not provide the required admin operations for:

- Property inventory and moderation.
- User directory and profile details.
- Report management.
- Dashboard overview statistics.

Do not substitute public or owner-scoped endpoints for these missing capabilities.

When real server data becomes available:

- Establish dedicated admin API contracts.
- Implement backend-enforced administrator authorization.
- Agree on the dashboard session and token strategy.
- Preserve meaningful backend error information, including `code`, `message`, and optional `details`.
- Never turn failed requests into success-shaped fallback data.
- Reassess TanStack Query when server caching, pagination, refetching, and mutation invalidation become real requirements.

Zustand can continue managing client-side state where appropriate, while TanStack Query may manage server state if the integration justifies it. Avoid duplicating ownership of the same server records between the two.

## State ownership

| State category | Owner | Examples |
| --- | --- | --- |
| Shared mock domain state | Zustand store | Properties, users, reports, and successful mock mutations. |
| Initial fictional records | Mock service | Seed data used to initialize the store. |
| Mock operation behavior | Admin service and mock implementation | Asynchronous reads, approval/rejection outcomes, and report updates. |
| Local UI state | React component state | Search input, filters, selected tabs, open dialogs, row selection, and sidebar visibility. |
| Future server state | Service layer, with TanStack Query if justified | API responses, pagination, caching, and mutation synchronization. |
| Authentication state | Not implemented in this phase | Future session and administrator authorization behavior. |

Do not persist mock administrative changes in localStorage. The demo should reset on reload so users do not mistake simulated actions for changes to the live platform.

## Loading, empty, and error behavior

Every data-dependent page should support explicit loading, empty, and error states.

### Loading states

- Preserve the page layout while data is loading.
- Use appropriate skeletons or loading indicators.
- Avoid unnecessary layout shifts.
- Prevent duplicate actions while an operation is in progress.

### Empty states

Distinguish between:

- No records existing.
- No records matching the current filters.
- No pending items requiring attention.

Provide useful next steps where appropriate.

### Error states

- Display a clear explanation of the problem.
- Provide a retry action for recoverable failures.
- Retain filters and relevant page context where practical.
- Never replace failed operations with empty arrays or zero-valued statistics that imply success.

Mock operations should use promises so the interface exercises realistic loading and error behavior.

## Administrative action behavior

Mock administrative actions must follow the documented domain rules.

### Property moderation

- Confirm approval or rejection before applying the action.
- Require a rejection reason.
- Update shared state only after the mock operation succeeds.
- Display success feedback only after the operation resolves.
- Ensure property status changes are reflected across all relevant pages.

### Report management

- Follow the documented report status transitions.
- Update shared state only after the mock operation succeeds.
- Reflect updated statuses consistently wherever report information appears.

### General behavior

- Clearly communicate that actions are simulated.
- Do not perform destructive user operations.
- Do not introduce role changes or owner verification workflows that are not supported by the product requirements.
- Use accessible labels, confirmation dialogs, and status announcements.
- Never communicate status through color alone.

## Quality and maintainability standards

The dashboard should be structured and implemented to a professional standard without overengineering the initial scope.

Maintain the following:

- Strict TypeScript types; avoid `any` unless there is a documented reason.
- Reusable components with clear responsibilities.
- Consistent design tokens and interaction patterns.
- Semantic HTML and accessible controls.
- Predictable state ownership.
- Clear service and store boundaries.
- No duplicated domain data.
- No direct backend calls during the mock phase.
- No unused dependencies or unnecessary abstraction layers.
- Responsive behavior across desktop, tablet, and mobile.
- Successful typecheck and production build before completion.

The objective is a maintainable dashboard that can support future real API integration without prematurely implementing infrastructure that the current product does not need.