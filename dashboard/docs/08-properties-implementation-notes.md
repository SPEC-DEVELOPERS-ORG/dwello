# Properties Implementation Notes

> Preparation document for the Properties feature. This is not a backend capability or implementation claim.

## Verified backend capabilities

The current backend has public and owner property operations, city filtering, and authentication middleware.

### Confirmed property endpoints

| Method | Path | Authentication | Behavior |
| --- | --- | --- | --- |
| `GET` | `/api/v1/cities` | None | Returns active cities |
| `GET` | `/api/v1/properties` | None | Searches active properties only |
| `GET` | `/api/v1/properties/:id` | Optional bearer | Public active property; owner/admin may see unpublished property |
| `GET` | `/api/v1/properties/mine` | Owner bearer | Paginated owner inventory, filtered by status |
| `POST` | `/api/v1/properties` | Owner bearer | Creates a draft |
| `PATCH` | `/api/v1/properties/:id` | Owner bearer | Updates a listing |
| `POST` | `/api/v1/properties/:id/submit` | Owner bearer | Moves draft/rejected/archived/rented listing to pending review |
| `POST` | `/api/v1/properties/:id/archive` | Owner bearer | Archives a listing |
| `POST` | `/api/v1/properties/:id/mark-rented` | Owner bearer | Moves an active listing to rented |
| `DELETE` | `/api/v1/properties/:id` | Owner bearer | Deletes only drafts |

The public search contract supports:

- `cityId`
- `subCity`
- `propertyType`
- `minPrice`
- `maxPrice`
- `minBedrooms`
- `furnished`
- `sort`: `newest`, `price_asc`, or `price_desc`
- `page`
- `pageSize`

Responses use `{ data, pagination }` with a default page size of 20 and a maximum page size of 50.

### Property response

The current property response is confirmed by `PropertySchema` and contains:

- Listing id and text fields
- Property type
- Nested city
- Sub-city, area, latitude and longitude
- Monthly rent and currency
- Deposit, bedrooms, bathrooms, area, furnishing and amenities
- Availability
- Status and rejection reason
- Published, created and updated timestamps
- Nested owner id, name and verification status

The current property response does **not** expose:

- Property images or image URLs
- Reviewer identity
- Review timestamps
- A submission timestamp

The database defines `reviewed_by`, `reviewed_at`, `published_at`, and `property_images`, but the existing property repository does not include those fields or image records in its API response.

## Missing admin capabilities

There are currently no mounted administrator property endpoints for:

- All-status property inventory
- Admin property search
- Admin property detail beyond `GET /properties/:id`
- Property approval
- Property rejection
- Reviewer metadata
- Property image records
- Admin overview aggregates

The pending contract therefore requires backend-team agreement and implementation, including:

- `GET /api/v1/admin/properties`
- `GET /api/v1/admin/properties/:id`
- `POST /api/v1/admin/properties/:id/approve`
- `POST /api/v1/admin/properties/:id/reject`

The rejection payload must be agreed explicitly. It should require at least a trimmed rejection reason. The review endpoints must set `reviewed_by` and `reviewed_at` and enforce administrator authorization.

There are also no confirmed report or user admin endpoints. They must not be substituted for property endpoints.

## Dashboard property types

The existing `Property` interface matches the current backend property response shape, including the nested city and owner summaries.

The remaining dashboard additions are preparation types:

- `CitySummary`
- `PropertyOwnerSummary`
- `AdministrativePropertyDetail`
- `PropertyModerationDetails`
- `PropertyReviewerSummary`
- `PropertyImage`
- `AdminPropertyListParams`

`AdministrativePropertyDetail` is a proposed type only. It must not be used to claim that images or moderation metadata already exist in API responses. The backend image contract needs a separate decision about signed or public image URLs and storage paths.

`PropertyListParams` now reflects the public property search contract.

## Mock data reconciliation

The current dashboard has no canonical property fixture module in the production runtime path. The Overview mock provider uses an isolated, fictional review/report snapshot and must not be treated as the property inventory source.

Before Properties implementation, create or designate one shared property fixture set that:

- Uses all six backend statuses
- Uses all six backend property types
- References existing mock owners
- Includes multiple cities and locations
- Includes pending submissions for moderation
- Includes owner verification variation
- Includes rejection reasons
- Clearly marks images as illustrations until a real image contract exists
- Uses `submittedAt` only as an explicitly identified mock-only field

The property fixtures should feed both the mock Properties provider and the existing Overview mock response through a shared canonical mock source. Do not copy the fixture arrays into either feature page.

## Provider and service design

Use the existing service boundary pattern:

```text
PropertiesPage
  -> Properties Zustand store
  -> Properties service
  -> Mock/API provider
```

Recommended dashboard files:

- `src/features/properties/PropertiesPage.tsx`
- `src/features/properties/components/PropertyTable.tsx`
- `src/features/properties/components/PropertyInspectionDrawer.tsx`
- `src/features/properties/components/PropertyModerationDialog.tsx`
- `src/stores/properties-store.ts`
- `src/services/properties.ts`
- `src/services/providers/mock-properties.ts`
- `src/services/providers/api-properties.ts`

Keep the service and store contracts shared across providers. Providers must return the same response types. API failures must set error state and must not fall back to mock records.

Development should explicitly select mock mode. Production must default to API mode and must not silently enable mock mode.

## Zustand integration

The Properties store should own:

- Loaded property records
- Pagination metadata
- Loading and error state
- Mutation-in-progress state
- Shared moderation updates

Temporary UI state such as search text, active filters, drawer open state and confirmation open state should remain local or be URL-addressed.

A successful mock or API moderation mutation should update the canonical properties collection and any Overview state derived from it. No separate property collection should exist in the Overview feature.

## URL-addressable drawer

Preserve the existing query convention:

- `/properties`
- `/properties?status=pending_review`
- `/properties?status=pending_review&property=<id>`
- `/properties?property=<id>`

Opening an inspection drawer adds `property` without removing existing filters. Closing the drawer removes only `property`. Browser Back should close or move between inspected records according to normal history behavior. Refresh should preserve the selected ID and fetch that property detail. Unknown IDs should use the shared not-found state.

## Moderation behavior

- Only `pending_review` properties expose approve and reject actions.
- Approval requires confirmation.
- Rejection requires a non-empty trimmed reason and confirmation.
- A successful mutation updates shared state and closes the drawer.
- A successful mock mutation is temporary and must be visibly identified as demo data.
- A real API mutation failure must not show success or alter state.
- Existing search, filters, sorting and pagination remain in place after a mutation.

## Existing backend gaps

Before real moderation can work, the backend team must provide:

1. Protected all-status inventory and detail list contracts.
2. Admin search, filtering and pagination behavior.
3. Approval and rejection operations.
4. Rejection reason validation.
5. Review identity and review timestamp fields in responses.
6. Submission timestamp or an agreed proxy.
7. Image metadata or image delivery contract.
8. Administrative overview aggregation, if required by the dashboard.

Do not use public `/properties` search or owner-only `/properties/mine` as substitutes for missing admin inventory endpoints.

## Implemented mock Properties architecture

The Properties workspace uses a dedicated feature store and provider contract:

```text
PropertiesPage
  -> properties-store
  -> properties service
  -> mock or API provider
```

The canonical mock property repository is `src/services/mocks/property-repository.ts`. It owns the in-memory fixture records and mutations for the running application session. The Overview mock provider derives property counts, the review queue, and lifecycle distribution from this same repository.

The provider mode uses `VITE_ADMIN_DATA_MODE`:

- Development defaults to `mock`
- Production defaults to `api`
- Explicit production mock mode is rejected
- API mode reports administrative property endpoints as unavailable
- API mode does not call public or owner property endpoints and does not fall back to mock data

The Properties store owns loaded records, pagination metadata, detail state, loading/error state and mutation state. URL search parameters remain the source of truth for search, filters, sorting and pagination. The drawer uses the `property` search parameter and preserves unrelated parameters.

Moderation mutations are available only for pending-review records in mock mode. Approval changes the canonical record to `active`; rejection requires a trimmed reason and changes the record to `rejected`. Success updates shared provider data and refreshes the Overview snapshot. API mutation failures have no success path.
