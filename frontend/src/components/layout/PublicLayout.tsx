import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '../Logo';
import { PublicNav } from './PublicNav';

export function PublicLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#content">Skip to content</a>
      <PublicNav />

      <main id="content" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo inverse />
            <p>Find a place that feels like home in Jimma.</p>
          </div>

          <nav aria-label="Homes">
            <h2>Homes</h2>
            <Link to="/properties">All homes</Link>
            <Link to="/properties?type=Apartment">Apartments</Link>
            <Link to="/properties?type=Villa">Villas</Link>
            <Link to="/explore-map">Map of Jimma</Link>
          </nav>

          <nav aria-label="For owners">
            <h2>For owners</h2>
            <Link to="/landlord/properties/new">List your property</Link>
          </nav>

          <nav aria-label="Dwello">
            <h2>Dwello</h2>
            <Link to="/about">About us</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/help">Help center</Link>
            <Link to="/login">Log in</Link>
          </nav>
        </div>

        <p className="footer-bottom">© {new Date().getFullYear()} Dwello</p>
      </footer>
    </>
  );
}
