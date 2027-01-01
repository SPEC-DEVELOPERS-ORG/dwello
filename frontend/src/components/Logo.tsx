import { Link } from 'react-router-dom';

interface LogoProps {
  inverse?: boolean;
}

export function Logo({ inverse = false }: LogoProps) {
  return (
    <Link to="/" className={`logo ${inverse ? 'logo-inverse' : ''}`} aria-label="Dwello home">
      {/* A doorway with one gate leaf standing open. */}
      <svg viewBox="0 0 20 26" width="20" height="26" aria-hidden="true">
        <path d="M1 1h18v20H1z" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M1 1l11 4.5v20L1 21z" fill="currentColor" />
      </svg>
      <span>Dwello</span>
    </Link>
  );
}
