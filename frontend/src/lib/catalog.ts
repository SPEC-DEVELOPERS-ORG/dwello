import { properties, type Property } from '../services/mocks/properties';

export const propertyTypes = ['Apartment', 'Studio', 'House', 'Villa', 'Shared room'];

export interface Neighborhood {
  name: string;
  homes: Property[];
  from: number;
}

export const neighborhoods: Neighborhood[] = [...new Set(properties.map((item) => item.neighborhood))].map((name) => {
  const homes = properties.filter((item) => item.neighborhood === name);
  return { name, homes, from: Math.min(...homes.map((item) => item.price)) };
});

/** The three checks every listing carries, in words a renter would use. */
export function listingChecks({ verified }: Property) {
  return [
    { name: 'Owner’s identity', done: verified.identity === 'verified', text: 'Who is renting the home out.' },
    { name: 'Ownership', done: verified.ownership === 'verified', text: 'That they have the right to rent it.' },
    { name: 'Listing details', done: verified.details === 'checked', text: 'That the description matches the home.' },
  ];
}
