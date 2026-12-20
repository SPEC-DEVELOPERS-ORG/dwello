
import { Link } from 'react-router-dom';
import { Logo } from '../Logo';

export function PublicNav() {
  return (
    <header className="public-nav">
      <div className="nav-inner">
        <Logo />

        <nav aria-label="Main navigation" className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/properties">Explore properties</Link>
          <Link className="mobile-map-link" to="/explore-map">
            Explore map
          </Link>
          <Link to="/about">About us</Link>
          <Link to="/contact">Contact</Link>
        </nav>

        <div className="nav-actions">

          <Link className="text-button" to="/login">
            Log in
          </Link>

          <Link className="button button-dark button-small" to="/register">
            Sign up
          </Link>
        </div>
      </div>
    </header>
  );
}
