import { Link } from 'react-router-dom';
import { properties } from '../services/mocks/properties';
import { PropertyCard } from '../components/PropertyCard';
import { SearchBox } from '../components/SearchBox';

export function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">Find your next home in Ethiopia</span>
          <h1>Discover a place<br />made for living.</h1>
          <p>Browse verified rentals across jimma and beyond.</p>
          <SearchBox large />
        </div>
      </section>
      <section className="section">
        <div className="section-heading"><div><span className="eyebrow">Curated for you</span><h2>Featured properties</h2></div><Link to="/properties">View all properties →</Link></div>
        <div className="property-grid">{properties.slice(0, 3).map((property) => <PropertyCard key={property.id} property={property} />)}</div>
      </section>
      <section className="location-section section">
        <div className="section-heading"><div><span className="eyebrow">Explore jimma</span><h2>Popular locations</h2></div></div>
        <div className="location-grid">
          {[
            ['Around Hospital', 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=85'],
            ['Gebriel', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85'],
            ['Around merkato', 'https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=900&q=85'],
          ].map(([name, image]) => (
            <Link key={name} to={`/properties?q=${name}`} className="location-card"><img src={image} alt="" /><span>{name}<small>Explore rentals →</small></span></Link>
          ))}
        </div>
      </section>
      <section className="owner-banner"><div><span className="eyebrow">For property owners</span><h2>Put your property in front of the right renters.</h2><p>Manage listings, inquiries, and viewing requests from one simple dashboard.</p></div><Link className="button button-light" to="/landlord/properties/new">List your property</Link></section>
    </>
  );
}
