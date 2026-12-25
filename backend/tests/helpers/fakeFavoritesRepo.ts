import type { PaginationQuery } from '../../src/shared/http/pagination.js';

/** In-memory stand-in for favorites.repository. */

export const saved: { userId: string; property_id: string; created_at: string }[] = [];
let clock = 0;

export const resetFavorites = () => {
  saved.length = 0;
  clock = 0;
};

const ofUser = (userId: string) => saved.filter((row) => row.userId === userId);

export const favoritesRepo = {
  count: async (userId: string) => ofUser(userId).length,
  exists: async (userId: string, propertyId: string) => ofUser(userId).some((row) => row.property_id === propertyId),
  add: async (userId: string, propertyId: string) => {
    saved.push({ userId, property_id: propertyId, created_at: new Date(Date.UTC(2026, 11, 25, 0, 0, ++clock)).toISOString() });
  },
  remove: async (userId: string, propertyId: string) => {
    const index = saved.findIndex((row) => row.userId === userId && row.property_id === propertyId);
    if (index !== -1) saved.splice(index, 1);
  },
  list: async (userId: string, { page, pageSize }: PaginationQuery) => {
    const rows = ofUser(userId).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return {
      rows: rows.slice((page - 1) * pageSize, page * pageSize).map(({ userId: _u, ...row }) => row),
      total: rows.length,
    };
  },
};
