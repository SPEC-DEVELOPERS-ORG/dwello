import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Checks } from '../components/Checks';
import { PropertyCard } from '../components/PropertyCard';
import { SaveButton } from '../components/SaveButton';
import { formatETB, plural } from '../lib/format';
import { photo, photoSet } from '../lib/photo';
import { properties, type Property } from '../services/mocks/properties';
import { NoticePage } from './NoticePage';

export function PropertyDetailsPage() {
  const { id } = useParams();
  const property = properties.find((item) => String(item.id) === id);

  if (!property) {
    return (
      <NoticePage title="This home isn’t listed">
        <p>It may have been rented or taken down. The other homes are still here.</p>
      </NoticePage>
    );
  }

  // The key resets the chosen photo when moving from one home to another.
  return <Details key={property.id} property={property} />;
}

function Details({ property }: { property: Property }) {
  const [current, setCurrent] = useState(0);

  const similar = properties
    .filter((item) => item.id !== property.id)
    .sort((a, b) => Math.abs(a.price - property.price) - Math.abs(b.price - property.price))
    .slice(0, 3);

  return (
    <>
      <title>{`${property.title} | Dwello`}</title>

      <div className="section details">
        <div className="details-heading">
          <div>
            <h1>{property.title}</h1>
            <p>{property.location}</p>
          </div>
          <SaveButton id={property.id} title={property.title} withText />
        </div>

        <div className={`gallery ${property.images.length > 1 ? '' : 'gallery-single'}`}>
          <img
            className="gallery-main"
            // The small photo is already loaded, so it holds the place of the large one.
            style={{ backgroundImage: `url("${photo(property.images[current], 480)}")` }}
            src={photo(property.images[current], 1600)}
            srcSet={photoSet(property.images[current], [800, 1600, 2000])}
            sizes="(max-width: 800px) 100vw, 75vw"
            alt={`${property.title}, photo ${current + 1} of ${property.images.length}`}
          />
          {property.images.length > 1 && (
            <div className="gallery-picker" role="group" aria-label="Choose a photo">
              {property.images.map((image, index) => (
                <button
                  type="button"
                  key={image}
                  aria-label={`Photo ${index + 1}`}
                  aria-pressed={index === current}
                  onClick={() => setCurrent(index)}
                >
                  <img src={photo(image, 480)} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="details-layout">
          <div className="details-main">
            <dl className="facts">
              <div><dt>Bedrooms</dt><dd>{property.bedrooms}</dd></div>
              <div><dt>Bathrooms</dt><dd>{property.bathrooms}</dd></div>
              <div><dt>Size</dt><dd>{property.area} m²</dd></div>
              <div><dt>Type</dt><dd>{property.type}</dd></div>
              <div><dt>Furnishing</dt><dd>{property.furnishing}</dd></div>
            </dl>

            <h2>About this home</h2>
            <p>{property.description}</p>

            <h2>What it has</h2>
            <ul className="amenities">
              {property.amenities.map((item) => <li key={item}>{item}</li>)}
            </ul>

            <h2>What’s been checked</h2>
            <Checks property={property} />
          </div>

          <aside className="contact-panel" aria-label="Price and contact">
            <p className="contact-price">
              {formatETB(property.price)} <small>a month</small>
            </p>
            <p>{plural(property.bedrooms, 'bedroom')} in {property.location.replace('Around', 'the area around')}</p>
            <Link className="button button-primary" to="/login">Log in to contact the owner</Link>
            <Link className="text-link" to={`/explore-map?q=${encodeURIComponent(property.neighborhood)}`}>
              See the area on the map
            </Link>
          </aside>
        </div>
      </div>

      <section className="section similar">
        <h2>Homes at a similar price</h2>
        <div className="property-grid">
          {similar.map((item) => <PropertyCard key={item.id} property={item} />)}
        </div>
      </section>
    </>
  );
}
