# Proposed Admin Overview API Contract

> **Proposal only — requires agreement and implementation by the backend team.** The current backend does not provide an administrative overview endpoint. The dashboard must not assume this contract exists in production until it is implemented and authorized server-side.

## Endpoint and authorization

```http
GET /api/v1/admin/overview
Authorization: Bearer <accessToken>
```

The backend must authenticate the bearer token and enforce the `admin` role. The frontend's role check is only for navigation and is not an authorization boundary.

## Response

The response body is an `OverviewResponse` object:

```ts
interface OverviewResponse {
  statistics: {
    pendingPropertyReviews: number;
    activeListings: number;
    totalRegisteredUsers: number;
    openReports: number;
  };
  propertyReviewQueue: Array<{
    id: string;
    title: string;
    propertyType: 'apartment' | 'condominium' | 'house' | 'villa' | 'studio' | 'room';
    city: { id: number; name: string };
    subCity: string | null;
    area: string | null;
    monthlyRent: number;
    currency: string;
    status: 'pending_review';
    submittedAt: string | null;
    createdAt: string;
    owner: {
      id: string;
      fullName: string;
      isVerified: boolean;
    };
  }>;
  openReportsQueue: Array<{
    id: string;
    reason: 'scam' | 'fake_photos' | 'wrong_price' | 'not_available' | 'duplicate' | 'other';
    status: 'open';
    createdAt: string;
    details: string | null;
    property: {
      id: string;
      title: string;
      city: { id: number; name: string };
      subCity: string | null;
    };
    reporter: { id: string; fullName: string } | null;
  }>;
  propertyLifecycle: {
    draft: number;
    pending_review: number;
    active: number;
    rented: number;
    rejected: number;
    archived: number;
  };
}
```

Example:

```json
{
  "statistics": {
    "pendingPropertyReviews": 2,
    "activeListings": 10,
    "totalRegisteredUsers": 18,
    "openReports": 2
  },
  "propertyReviewQueue": [
    {
      "id": "4e83198b-c155-4dbd-953c-91975d0e4611",
      "title": "Light-filled villa with a private garden",
      "propertyType": "villa",
      "city": { "id": 1, "name": "Addis Ababa" },
      "subCity": "Summit",
      "area": "Summit Road",
      "monthlyRent": 78000,
      "currency": "ETB",
      "status": "pending_review",
      "submittedAt": "2026-12-21T08:40:00.000Z",
      "createdAt": "2026-12-20T15:20:00.000Z",
      "owner": {
        "id": "4cfb5e88-a88d-45cc-a46a-b60f8de3ac12",
        "fullName": "Daniel Tesfaye",
        "isVerified": true
      }
    }
  ],
  "openReportsQueue": [
    {
      "id": "7c9b7027-90bc-4642-89a5-9d14c4a5bd68",
      "reason": "fake_photos",
      "status": "open",
      "createdAt": "2026-12-22T12:30:00.000Z",
      "details": "The interior photographs may not match the listed property.",
      "property": {
        "id": "4e83198b-c155-4dbd-953c-91975d0e4611",
        "title": "Light-filled villa with a private garden",
        "city": { "id": 1, "name": "Addis Ababa" },
        "subCity": "Summit"
      },
      "reporter": {
        "id": "5b030cb0-96d6-4899-ad30-95cfc43168d5",
        "fullName": "Helina Kebede"
      }
    },
    {
      "id": "229839b4-1c1c-4f78-b216-4f0636e74b8a",
      "reason": "wrong_price",
      "status": "open",
      "createdAt": "2026-12-21T16:05:00.000Z",
      "details": null,
      "property": {
        "id": "a2f81dc2-c38e-47b0-9b49-4479b913f61e",
        "title": "Quiet two-bedroom near the botanical gardens",
        "city": { "id": 1, "name": "Addis Ababa" },
        "subCity": "Yeka"
      },
      "reporter": null
    }
  ],
  "propertyLifecycle": {
    "draft": 3,
    "pending_review": 2,
    "active": 10,
    "rented": 4,
    "rejected": 2,
    "archived": 3
  }
}
```

## Data and sorting requirements

- `statistics` contains authoritative server aggregates. `propertyLifecycle` contains a count for every current property status; `pending_review` should match `statistics.pendingPropertyReviews`.
- Return at most **5** property reviews and **5** open reports.
- Sort the property review queue oldest first by submission time. `submittedAt` is nullable because the current schema has no dedicated submission timestamp. The backend team must agree whether to introduce a submission event/timestamp or use `createdAt` as a documented proxy.
- Sort open reports newest first by `createdAt`.
- `reporter: null` represents an anonymous, unavailable, or deleted reporter; clients must not fabricate reporter details.
- The current property response does not include listing images. The dashboard uses a labeled illustration in place of a photo.

## Development provider

`src/services/overview.ts` exports one `getOverview()` entry point. It selects one provider at application build/runtime configuration:

- Development with no `VITE_DATA_PROVIDER`: mock provider.
- `VITE_DATA_PROVIDER=mock`: explicitly use the mock provider in development.
- Production with no provider set: API provider.
- `VITE_DATA_PROVIDER=api`: explicitly use the API provider.
- Production with `VITE_DATA_PROVIDER=mock`: rejected during application initialization.

The mock provider returns the same `OverviewResponse` type and uses isolated, fictional records. API errors are surfaced to the page; there is no mock fallback. The API provider calls this proposed endpoint using the authenticated bearer token. Until the backend implements it, the production provider will return an API error rather than fabricated data.
