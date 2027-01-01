import { listingChecks } from '../lib/catalog';
import type { Property } from '../services/mocks/properties';
import { Icon } from './Icon';

export function Checks({ property }: { property: Property }) {
  return (
    <ul className="checks">
      {listingChecks(property).map(({ name, done, text }) => (
        <li key={name}>
          <span className={`check-mark ${done ? 'is-done' : ''}`}>
            <Icon name={done ? 'check' : 'clock'} />
          </span>
          <div>
            <strong>{name}</strong>
            <p>{text}</p>
          </div>
          <em>{done ? 'Checked' : 'Pending'}</em>
        </li>
      ))}
    </ul>
  );
}
