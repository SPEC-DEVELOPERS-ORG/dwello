import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Icon } from '../Icon';
import { Logo } from '../Logo';

export function PublicNav() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location]);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className="public-nav">
      <div className="nav-inner">
        <Logo />

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="main-menu"
          aria-label="Menu"
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name={open ? 'close' : 'menu'} size={26} />
        </button>

        <div id="main-menu" className={`nav-menu ${open ? 'is-open' : ''}`}>
          <nav aria-label="Main navigation" className="nav-links">
            <NavLink to="/properties">Homes</NavLink>
            <NavLink to="/explore-map">Map</NavLink>
            <NavLink to="/about">About us</NavLink>
            <NavLink to="/contact">Contact</NavLink>
          </nav>

          <div className="nav-actions">
            <NavLink to="/landlord/properties/new">List your property</NavLink>
            <NavLink to="/login">Log in</NavLink>
            <Link className="button button-primary" to="/register">Sign up</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
