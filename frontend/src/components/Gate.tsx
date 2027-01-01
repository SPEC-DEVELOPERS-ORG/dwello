import { useEffect, useState } from 'react';

// The gate opens once per visit, not every time someone returns to the home page.
let hasOpened = false;

/** Pressed-steel diamonds, lit from the top left like a painted compound gate. */
export function GatePattern({ id }: { id: string }) {
  return (
    <svg className="gate-pattern" aria-hidden="true">
      <defs>
        <pattern id={id} width="72" height="96" patternUnits="userSpaceOnUse">
          <path d="M36 6 6 48h30z" fill="#fff" fillOpacity=".13" />
          <path d="M36 6l30 42H36z" fill="#fff" fillOpacity=".05" />
          <path d="M36 90 6 48h30z" fill="#000" fillOpacity=".10" />
          <path d="M36 90l30-42H36z" fill="#000" fillOpacity=".24" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function GateLeaf({ side }: { side: 'left' | 'right' }) {
  return (
    <div className={`gate-leaf gate-leaf-${side}`}>
      <div className="gate-panel"><GatePattern id={`gate-${side}-top`} /></div>
      <div className="gate-panel gate-panel-plain">
        {side === 'left' && <span lang="am">የሚከራይ ቤት</span>}
      </div>
      <div className="gate-panel"><GatePattern id={`gate-${side}-bottom`} /></div>
    </div>
  );
}

export function Gate() {
  const [alreadyOpen] = useState(() => hasOpened);

  useEffect(() => {
    hasOpened = true;
  }, []);

  return (
    <div className={`gate ${alreadyOpen ? 'gate-open' : ''}`} aria-hidden="true">
      <GateLeaf side="left" />
      <GateLeaf side="right" />
    </div>
  );
}
