import type { CreatePropertyBody } from '../../modules/properties/properties.schemas.js';

/** example.com can't receive email and 202-555-01xx numbers are reserved for fiction: nobody real is contacted. */
export const DEMO_USERS = {
  abebe: { email: 'demo.abebe@example.com', fullName: 'Abebe (Demo owner)', phone: '+12025550101', role: 'owner', verified: true },
  sara: { email: 'demo.sara@example.com', fullName: 'Sara (Demo owner)', phone: '+12025550102', role: 'owner', verified: false },
  hana: { email: 'demo.hana@example.com', fullName: 'Hana (Demo renter)', phone: '+12025550103', role: 'renter', verified: false },
} as const;

export type DemoUserKey = keyof typeof DEMO_USERS;

export interface DemoListing extends Omit<CreatePropertyBody, 'cityId'> {
  owner: 'abebe' | 'sara';
  city: string;
  status: 'active' | 'pending_review' | 'rejected' | 'draft';
}

const NOTE = '\n\nDemo listing for testing. This is not a real house.';

const listing = (
  owner: DemoListing['owner'],
  status: DemoListing['status'],
  [city, subCity, area]: [string, string, string],
  propertyType: DemoListing['propertyType'],
  title: string,
  description: string,
  [monthlyRent, bedrooms, bathrooms, areaSqm]: [number, number, number, number],
  isFurnished: boolean,
  amenities: string[],
): DemoListing => ({
  owner, status, city, subCity, area, propertyType, title, isFurnished, amenities,
  monthlyRent, bedrooms, bathrooms, areaSqm,
  description: description + NOTE,
  depositAmount: monthlyRent * 2,
});

export const DEMO_LISTINGS: DemoListing[] = [
  listing('abebe', 'active', ['Addis Ababa', 'Bole', 'Near Edna Mall'], 'apartment', 'Bright 2 bedroom apartment in Bole',
    'Third floor with a balcony and an elevator. Shops and transport are a short walk away.', [45000, 2, 2, 95], true, ['wifi', 'parking', 'elevator', 'security_guard']),
  listing('abebe', 'active', ['Addis Ababa', 'Yeka', 'Megenagna'], 'condominium', '1 bedroom condominium close to Megenagna',
    'Quiet block with a water tank. Good for a couple or a single person.', [18000, 1, 1, 52], false, ['water_tank', 'parking']),
  listing('abebe', 'active', ['Addis Ababa', 'Kirkos', 'Kazanchis'], 'studio', 'Furnished studio in Kazanchis',
    'Small and modern studio close to offices. Ready to move in.', [22000, 0, 1, 34], true, ['wifi', 'generator']),
  listing('abebe', 'active', ['Adama', 'Bole', 'Near the university'], 'house', '3 bedroom family house in Adama',
    'Private compound with space for two cars and a small garden.', [20000, 3, 2, 160], false, ['parking', 'garden', 'water_tank']),
  listing('sara', 'active', ['Hawassa', 'Tabor', 'Lake side'], 'villa', 'Villa near the lake in Hawassa',
    'Large villa with a garden, a service quarter and a view of the lake.', [55000, 4, 3, 280], true, ['garden', 'parking', 'security_guard', 'generator']),
  listing('sara', 'active', ['Bahir Dar', 'Belay Zeleke', 'Near the main road'], 'apartment', '2 bedroom apartment in Bahir Dar',
    'Second floor, sunny in the morning, water all day.', [15000, 2, 1, 80], false, ['water_tank', 'balcony']),
  listing('sara', 'active', ['Jimma', 'Hermata', 'Near Jimma University'], 'room', 'Single room for a student in Jimma',
    'Room in a shared compound, ten minutes on foot from the university.', [3500, 1, 1, 16], false, ['shared_kitchen']),
  listing('sara', 'active', ['Dire Dawa', 'Kezira', 'Near the train station'], 'house', 'Shaded 2 bedroom house in Kezira',
    'Old style house with a cool, shaded yard.', [12000, 2, 1, 110], false, ['garden', 'water_tank']),
  listing('abebe', 'pending_review', ['Addis Ababa', 'Lideta', 'Near the condominiums'], 'condominium', '2 bedroom condominium in Lideta',
    'Fifth floor, newly painted. Waiting for an admin to review it.', [21000, 2, 1, 68], false, ['parking']),
  listing('sara', 'pending_review', ['Gondar', 'Maraki', 'Near the university'], 'apartment', 'New 1 bedroom apartment in Gondar',
    'First tenant in a new building. Waiting for an admin to review it.', [9000, 1, 1, 48], false, ['water_tank', 'balcony']),
  listing('sara', 'rejected', ['Addis Ababa', 'Bole', 'Bole'], 'villa', 'Luxury villa for a very low price',
    'Shows how a rejected listing looks to its owner and to admins.', [5000, 5, 4, 400], true, ['pool']),
  listing('abebe', 'draft', ['Mekelle', 'Hawelti', 'City centre'], 'house', 'Unfinished listing in Mekelle',
    'Shows how a draft looks to its owner.', [14000, 3, 1, 120], false, []),
];

export const REJECTION_REASON = 'The price does not match the photos. Please correct it and submit the listing again.';
export const INQUIRY_MESSAGE = 'Hello, is this still available? I would like to visit on Saturday.';
export const REPORT_DETAILS = 'The photos look different from the description (demo report).';
