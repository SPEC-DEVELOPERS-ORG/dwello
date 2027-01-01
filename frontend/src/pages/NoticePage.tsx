import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GateLeaf } from '../components/Gate';

interface NoticePageProps {
  title: string;
  /** Shown beside the text. Without one, the gate is closed. */
  image?: string;
  children: ReactNode;
}

/** A short page for things that are missing or not open yet. */
export function NoticePage({ title, image, children }: NoticePageProps) {
  return (
    <section className="notice-page">
      <title>{`${title} | Dwello`}</title>
      <div className="notice-text">
        <h1>{title}</h1>
        {children}
        <div className="notice-actions">
          <Link className="button button-primary" to="/properties">Browse homes</Link>
          <Link className="text-link" to="/explore-map">Open the map</Link>
        </div>
      </div>
      <div className="notice-gate" aria-hidden="true">
        {image ? <img src={image} alt="" /> : <GateLeaf side="left" />}
      </div>
    </section>
  );
}
