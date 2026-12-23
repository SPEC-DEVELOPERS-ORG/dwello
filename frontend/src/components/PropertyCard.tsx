import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Property } from '../services/mocks/properties';
import { formatETB } from '../lib/format';

interface PropertyCardProps {
  property: Property;
  compact?: boolean;
}

export function PropertyCard({
  property,
  compact = false,
}: PropertyCardProps) {
  const [saved, setSaved] = useState(false);

  return (
    <article
      className={`property-card ${
        compact ? 'property-card-compact' : ''
      }`}
    >
      <Link
        to={`/properties/${property.id}`}
        className="property-image-wrap"
      >
        <img src={property.image} alt={property.title} />
        <span className="property-type">{property.type}</span>
      </Link>

      <button
        type="button"
        className={`save-button ${saved ? 'saved' : ''}`}
        onClick={() => setSaved((value) => !value)}
        aria-label={
          saved ? 'Remove from saved properties' : 'Save property'
        }
        aria-pressed={saved}
      >
        {saved ? '♥' : '♡'}
      </button>

      <Link
        to={`/properties/${property.id}`}
        className="property-card-body"
      >
        <div className="price">
          {formatETB(property.price)}
          <small>/month</small>
        </div>

        <h3>{property.title}</h3>
        <p>{property.location}</p>

        <div className="property-facts">
          <span>{property.bedrooms} beds</span>
          <span>{property.bathrooms} baths</span>
          <span>{property.area} m²</span>
        </div>
      </Link>
    </article>
  );
}
