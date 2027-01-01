import { useSaved } from '../lib/saved';
import { Icon } from './Icon';

export function SaveButton({ id, title, withText = false }: { id: number; title: string; withText?: boolean }) {
  const [saved, toggle] = useSaved(id);

  return (
    <button
      type="button"
      className={`save-button ${saved ? 'saved' : ''} ${withText ? 'save-button-text' : ''}`}
      onClick={toggle}
      aria-label={`Save ${title}`}
      aria-pressed={saved}
    >
      <Icon name="heart" filled={saved} />
      {withText && <span>{saved ? 'Saved' : 'Save'}</span>}
    </button>
  );
}
