import type { PropertyStatus, PropertyType } from '../../../types/admin.ts';

export const propertyStatusOptions: { value: PropertyStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'pending_review', label: 'Pending review' },
  { value: 'active', label: 'Active' },
  { value: 'rented', label: 'Rented' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'archived', label: 'Archived' },
];

export const propertyTypeOptions: { value: PropertyType | 'all'; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'condominium', label: 'Condominium' },
  { value: 'house', label: 'House' },
  { value: 'villa', label: 'Villa' },
  { value: 'studio', label: 'Studio' },
  { value: 'room', label: 'Room' },
];

export const propertySortOptions = [
  { value: 'submittedAt:desc', label: 'Most recently submitted' },
  { value: 'submittedAt:asc', label: 'Oldest submission' },
  { value: 'monthlyRent:desc', label: 'Highest monthly rent' },
  { value: 'monthlyRent:asc', label: 'Lowest monthly rent' },
] as const;
