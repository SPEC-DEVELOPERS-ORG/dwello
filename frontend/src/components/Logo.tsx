
import { Link } from 'react-router-dom';

interface LogoProps {
  inverse?: boolean;
}

export function Logo({ inverse = false }: LogoProps) {
  return (
    <Link
      to="/"
      className={`logo ${inverse ? 'logo-inverse' : ''}`}
      aria-label="Dwello home"
    >
      <span className="logo-mark" aria-hidden="true">
        D
      </span>
      <span>dwello</span>
    </Link>
  );
}
