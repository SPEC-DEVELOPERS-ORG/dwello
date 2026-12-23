import type { OverviewResponse, PropertyStatus } from '../../types/admin.ts';
import { getMockPropertyRecords } from '../mocks/property-repository.ts';

const buildMockOverview = (): OverviewResponse => {
  const properties = getMockPropertyRecords();
  const pending = properties
    .filter((property) => property.status === 'pending_review')
    .sort((left, right) => (left.submittedAt ?? left.createdAt).localeCompare(right.submittedAt ?? right.createdAt));
  const lifecycle: Record<PropertyStatus, number> = {
    draft: 0,
    pending_review: 0,
    active: 0,
    rented: 0,
    rejected: 0,
    archived: 0,
  };
  properties.forEach((property) => lifecycle[property.status] += 1);

  return {
  statistics: {
    pendingPropertyReviews: pending.length,
    activeListings: lifecycle.active,
    totalRegisteredUsers: 18,
    openReports: 2,
  },
  propertyReviewQueue: pending.map((property) => ({
    id: property.id,
    title: property.title,
    propertyType: property.propertyType,
    city: property.city,
    subCity: property.subCity,
    area: property.area,
    monthlyRent: property.monthlyRent,
    currency: property.currency,
    status: property.status,
    submittedAt: property.submittedAt,
    createdAt: property.createdAt,
    owner: property.owner,
  })),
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
  propertyLifecycle: lifecycle,
  };
};

export async function getMockOverview(): Promise<OverviewResponse> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 280));
  return buildMockOverview();
}
