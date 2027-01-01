import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Checks } from '../components/Checks';
import { Gate, GatePattern } from '../components/Gate';
import { PropertyCard } from '../components/PropertyCard';
import { SearchBox } from '../components/SearchBox';
import { neighborhoods } from '../lib/catalog';
import { formatETB, plural } from '../lib/format';
import { HERO_PHOTO, photo, photoSet } from '../lib/photo';
import { properties } from '../services/mocks/properties';

// The villa leads because its photo carries the large frame best.
const featured = [properties[1], properties[0], properties[5]];
// Three homes whose checks are at different stages.
const checked = [properties[4], properties[3], properties[2]];

export function HomePage() {
  const [checkedHome, setCheckedHome] = useState(checked[0]);
  const [area, setArea] = useState(neighborhoods[0]);

  return (
    <>
      <title>Dwello: homes to rent in Jimma</title>

      <section className="hero">
        <div className="hero-scene">
          <img
            src={photo(HERO_PHOTO, 1600)}
            srcSet={photoSet(HERO_PHOTO, [900, 1600, 2400])}
            sizes="100vw"
            alt="A white house at the end of a garden path"
            fetchPriority="high"
          />
          <Gate />
        </div>
        <div className="hero-content">
          <h1>See what’s behind the gate.</h1>
          <div>
            <p>Homes to rent across Jimma, with photos, monthly prices and the checks made on each one.</p>
            <SearchBox />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <h2>Homes to look at first</h2>
          <Link className="text-link" to="/properties">See all {properties.length} homes</Link>
        </div>
        <div className="featured">
          {featured.map((property, index) => (
            <PropertyCard key={property.id} property={property} lead={index === 0} />
          ))}
        </div>
      </section>

      <section className="checks-section">
        <div className="section checks-layout">
          <div className="checks-photo">
            <img key={checkedHome.id} src={photo(checkedHome.image, 1200)} alt="" loading="lazy" />
            <div className="checks-picker" role="group" aria-label="Choose a home to see its checks">
              {checked.map((property) => (
                <button
                  type="button"
                  key={property.id}
                  aria-pressed={property.id === checkedHome.id}
                  aria-label={property.title}
                  onClick={() => setCheckedHome(property)}
                >
                  <img src={photo(property.image, 240)} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          </div>
          <div className="checks-text">
            <h2>Know what’s been checked before you visit.</h2>
            <p>Every home carries the same three checks. If one isn’t finished, the listing says so.</p>
            <div aria-live="polite">
              <Link className="text-link" to={`/properties/${checkedHome.id}`}>{checkedHome.title}</Link>
              <Checks property={checkedHome} />
            </div>
          </div>
        </div>
      </section>

      <section className="section areas">
        <div className="section-heading">
          <h2>Start with a neighborhood</h2>
          <Link className="text-link" to="/explore-map">Open the map</Link>
        </div>
        <div className="areas-layout">
          <ul>
            {neighborhoods.map((item) => (
              <li key={item.name} className={item.name === area.name ? 'is-active' : ''}>
                <Link
                  to={`/properties?q=${encodeURIComponent(item.name)}`}
                  onMouseEnter={() => setArea(item)}
                  onFocus={() => setArea(item)}
                >
                  <strong>{item.name}</strong>
                  <span>{plural(item.homes.length, 'home')}, from {formatETB(item.from)} a month</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="areas-photos" aria-hidden="true">
            {neighborhoods.map((item) => (
              <img
                key={item.name}
                className={item.name === area.name ? 'is-active' : ''}
                src={photo(item.homes[0].images[1] ?? item.homes[0].image, 1200)}
                alt=""
                loading="lazy"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="owner-banner">
        <GatePattern id="owner-gate" />
        <div className="section">
          <h2>Put your property in front of the right renters.</h2>
          <div>
            <p>Manage listings, inquiries and viewing requests from one dashboard.</p>
            <Link className="button button-light" to="/landlord/properties/new">List your property</Link>
          </div>
        </div>
      </section>
    </>
  );
}
