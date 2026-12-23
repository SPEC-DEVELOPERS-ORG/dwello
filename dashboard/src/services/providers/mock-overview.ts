import type { OverviewResponse } from '../../types/admin.ts';

const mockOverview: OverviewResponse = {
  statistics: {
    pendingPropertyReviews: 2,
    activeListings: 10,
    totalRegisteredUsers: 18,
    openReports: 2,
  },
  propertyReviewQueue: [
    {
      id: '4e83198b-c155-4dbd-953c-91975d0e4611',
      title: 'Light-filled villa with a private garden',
      propertyType: 'villa',
      city: { id: 1, name: 'Addis Ababa' },
      subCity: 'Summit',
      area: 'Summit Road',
      monthlyRent: 78000,
      currency: 'ETB',
      status: 'pending_review',
      submittedAt: '2026-12-21T08:40:00.000Z',
      createdAt: '2026-12-20T15:20:00.000Z',
      owner: {
        id: '4cfb5e88-a88d-45cc-a46a-b60f8de3ac12',
        fullName: 'Daniel Tesfaye',
        isVerified: true,
      },
    },
    {
      id: 'a2f81dc2-c38e-47b0-9b49-4479b913f61e',
      title: 'Quiet two-bedroom near the botanical gardens',
      propertyType: 'apartment',
      city: { id: 1, name: 'Addis Ababa' },
      subCity: 'Yeka',
      area: 'Kotebe',
      monthlyRent: 42000,
      currency: 'ETB',
      status: 'pending_review',
      submittedAt: '2026-12-22T10:15:00.000Z',
      createdAt: '2026-12-22T10:15:00.000Z',
      owner: {
        id: 'f2c46e55-6491-486f-85ce-a1e3a170ca45',
        fullName: 'Marta Alemu',
        isVerified: false,
      },
    },
  ],
  openReportsQueue: [
    {
      id: '7c9b7027-90bc-4642-89a5-9d14c4a5bd68',
      reason: 'fake_photos',
      status: 'open',
      createdAt: '2026-12-22T12:30:00.000Z',
      details: 'The interior photographs may not match the listed property.',
      property: {
        id: '4e83198b-c155-4dbd-953c-91975d0e4611',
        title: 'Light-filled villa with a private garden',
        city: { id: 1, name: 'Addis Ababa' },
        subCity: 'Summit',
      },
      reporter: {
        id: '5b030cb0-96d6-4899-ad30-95cfc43168d5',
        fullName: 'Helina Kebede',
      },
    },
    {
      id: '229839b4-1c1c-4f78-b216-4f0636e74b8a',
      reason: 'wrong_price',
      status: 'open',
      createdAt: '2026-12-21T16:05:00.000Z',
      details: 'The monthly price shown differs from the one provided during inquiry.',
      property: {
        id: 'a2f81dc2-c38e-47b0-9b49-4479b913f61e',
        title: 'Quiet two-bedroom near the botanical gardens',
        city: { id: 1, name: 'Addis Ababa' },
        subCity: 'Yeka',
      },
      reporter: null,
    },
  ],
  propertyLifecycle: {
    draft: 3,
    pending_review: 2,
    active: 10,
    rented: 4,
    rejected: 2,
    archived: 3,
  },
};

export async function getMockOverview(): Promise<OverviewResponse> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 280));
  return mockOverview;
}
