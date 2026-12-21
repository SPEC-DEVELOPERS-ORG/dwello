
import type { Property } from '../../services/mocks/properties';

type DemoLocation = {
  latitude: number;
  longitude: number;
};

export const jimmaCenter: [number, number] = [7.6731, 36.8344];

const demoLocations: Partial<Record<Property['id'], DemoLocation>> = {
  1: { latitude: 7.6812, longitude: 36.8258 },
  2: { latitude: 7.6697, longitude: 36.8442 },
  3: { latitude: 7.6751, longitude: 36.8354 },
  4: { latitude: 7.6864, longitude: 36.8391 },
  5: { latitude: 7.6649, longitude: 36.8307 },
  6: { latitude: 7.6791, longitude: 36.8479 },
};

export function getDemoLocation(
  propertyId: Property['id']
): DemoLocation | undefined {
  return demoLocations[propertyId];
}
