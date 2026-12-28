import type { CitySummary } from '../../types/admin.ts';

const mockCities: CitySummary[] = [
  { id: 1, name: 'Addis Ababa' },
  { id: 2, name: 'Adama' },
  { id: 3, name: 'Jimma' },
  { id: 4, name: 'Hawassa' },
  { id: 5, name: 'Bahir Dar' },
  { id: 6, name: 'Gondar' },
  { id: 7, name: 'Dire Dawa' },
  { id: 8, name: 'Mekelle' },
];

export async function listMockCities(): Promise<CitySummary[]> {
  return mockCities.map((city) => ({ ...city }));
}
