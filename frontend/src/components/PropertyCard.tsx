import { Link } from 'react-router-dom';
import type { Property } from '../services/mocks/properties';
import { formatETB, plural } from '../lib/format';
import { photo, photoSet } from '../lib/photo';
import { SaveButton } from './SaveButton';

interface PropertyCardProps {
  property: Property;
  /** The one large card that leads a group. */
  lead?: boolean;
}

export function PropertyCard({ property, lead = false }: PropertyCardProps) {
  return (
    <article className={`property-card ${lead ? 'property-card-lead' : ''}`}>
      <div className="property-photo">
        <img
          src={photo(property.image, 900)}
          srcSet={photoSet(property.image, lead ? [700, 1200, 1800] : [480, 900, 1200])}
          sizes={lead ? '(max-width: 800px) 100vw, 60vw' : '(max-width: 800px) 100vw, 33vw'}
          alt=""
          loading="lazy"
        />
      </div>
      <div className="property-text">
        <h3>
          <Link to={`/properties/${property.id}`}>{property.title}</Link>
        </h3>
        <p className="price">
          {formatETB(property.price)} <small>a month</small>
        </p>
        <p className="property-facts">
          {property.type}, {property.neighborhood}
          <br />
          {plural(property.bedrooms, 'bed')}, {plural(property.bathrooms, 'bath')}, {property.area} m²
        </p>
      </div>
      <SaveButton id={property.id} title={property.title} />
    </article>
  );
}
