
import { Link, Outlet } from 'react-router-dom';
import { Logo } from '../Logo';
import { PublicNav } from './PublicNav';

export function PublicLayout() {
  return (
    <>
      <PublicNav />

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer-grid">
          <div>
            <Logo inverse />
            <p>Find a place that feels like home in Jimma.</p>
          </div>

          <div>
            <strong>Explore</strong>
            <Link to="/properties">Properties</Link>
            <Link to="/properties?type=Apartment">Apartments</Link>
            <Link to="/properties?type=Villa">Houses & villas</Link>
          </div>

          <div>
            <strong>For owners</strong>
            <Link to="/landlord/properties/new">List a property</Link>
          </div>

          <div>
            <strong>Dwello</strong>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/help">Help center</Link>
            <Link to="/login">Sign in</Link>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Dwello</span>
          <span>Privacy · Terms · Accessibility</span>
        </div>
      </footer>
    </>
  );
}
