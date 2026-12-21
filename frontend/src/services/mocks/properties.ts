export type Property = {
  id: number;
  title: string;
  location: string;
  neighborhood: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  area: number;
  type: string;
  furnishing: string;
  image: string;
  images: string[];
  verified: {
    identity: 'verified' | 'pending';
    ownership: 'verified' | 'pending';
    details: 'checked' | 'pending';
  };
  amenities: string[];
  description: string;
};

export const properties: Property[] = [
  {
    id: 1,
    title: 'Modern apartment near Gebriel',
    location: 'Gebriel, jimma',
    neighborhood: 'Gebriel',
    price: 15000,
    bedrooms: 2,
    bathrooms: 2,
    area: 118,
    type: 'Apartment',
    furnishing: 'Semi-furnished',
    image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85',
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&w=1200&q=85',
    ],
    verified: { identity: 'verified', ownership: 'verified', details: 'checked' },
    amenities: ['Parking', 'Elevator', 'Water tank', 'Security', 'Balcony'],
    description: 'A bright and thoughtfully finished apartment in a central, well-connected neighborhood. The property offers generous living space, reliable utilities, and convenient access to offices, cafes, and local services.',
  },
  {
    id: 2,
    title: 'Spacious family villa in Around merkato',
    location: 'Around merkato, jimma',
    neighborhood: 'Around merkato',
    price: 20000,
    bedrooms: 4,
    bathrooms: 3,
    area: 240,
    type: 'Villa',
    furnishing: 'Unfurnished',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1200&q=85',
    ],
    verified: { identity: 'verified', ownership: 'pending', details: 'checked' },
    amenities: ['Private compound', 'Parking', 'Garden', 'Security', 'Backup power'],
    description: 'A spacious family home with separate living areas, outdoor space, and a quiet residential setting. Ideal for families seeking privacy and room to grow.',
  },
  {
    id: 3,
    title: 'Serviced studio near Around Hospital',
    location: 'Around Hospital, jimma',
    neighborhood: 'Around Hospital',
    price: 35000,
    bedrooms: 1,
    bathrooms: 1,
    area: 62,
    type: 'Studio',
    furnishing: 'Furnished',
    image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=85',
    images: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=85',
    ],
    verified: { identity: 'verified', ownership: 'verified', details: 'checked' },
    amenities: ['Internet', 'Elevator', 'Parking', 'Security', 'Gym'],
    description: 'An efficient furnished studio close to restaurants, transport links, and everyday amenities. A practical option for professionals seeking a secure central location.',
  },
  {
    id: 4,
    title: 'Light-filled apartment in Around Hospital',
    location: 'Around Hospital, jimma',
    neighborhood: 'Around Hospital',
    price: 42000,
    bedrooms: 3,
    bathrooms: 2,
    area: 145,
    type: 'Apartment',
    furnishing: 'Semi-furnished',
    image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=85',
    images: [
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=85',
    ],
    verified: { identity: 'pending', ownership: 'verified', details: 'pending' },
    amenities: ['Parking', 'Balcony', 'Water tank', 'Security'],
    description: 'A comfortable three-bedroom apartment with large windows, practical storage, and a peaceful neighborhood setting.',
  },
  {
    id: 5,
    title: 'Quiet shared room near kito',
    location: 'Gebrel, jimma',
    neighborhood: 'Gebrel',
    price: 18000,
    bedrooms: 1,
    bathrooms: 1,
    area: 38,
    type: 'Shared room',
    furnishing: 'Furnished',
    image: 'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=85',
    images: ['https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=85'],
    verified: { identity: 'verified', ownership: 'pending', details: 'checked' },
    amenities: ['Internet', 'Kitchen', 'Laundry', 'Water tank'],
    description: 'A furnished room in a shared residence with practical communal spaces and dependable utility infrastructure.',
  },
  {
    id: 6,
    title: 'Premium residence at Around Merkato',
    location: 'Around Merkato, jimma',
    neighborhood: 'Around Merkato',
    price: 25000,
    bedrooms: 3,
    bathrooms: 3,
    area: 210,
    type: 'Apartment',
    furnishing: 'Fully furnished',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    images: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85',
    ],
    verified: { identity: 'verified', ownership: 'verified', details: 'checked' },
    amenities: ['Lift', 'Gym', 'Parking', 'Security', 'Backup power', 'Pool'],
    description: 'A premium furnished residence with polished interiors and residential amenities in a prestigious established neighborhood.',
  },
];
