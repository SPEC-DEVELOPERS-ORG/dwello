import { ApiError } from '../../lib/api/api-errors.ts';

const unavailable = () => new ApiError(
  501,
  'ADMIN_PROPERTIES_NOT_INTEGRATED',
  'Administrative property operations are not available in the backend yet.',
);

export async function listApiProperties(_params?: unknown): Promise<never> {
  throw unavailable();
}

export async function getApiProperty(_propertyId?: string): Promise<never> {
  throw unavailable();
}

export async function approveApiProperty(_propertyId?: string): Promise<never> {
  throw unavailable();
}

export async function rejectApiProperty(_propertyId?: string, _reason?: string): Promise<never> {
  throw unavailable();
}
