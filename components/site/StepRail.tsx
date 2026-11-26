'use client';
/* Steps done in turn. Click a step (or use the arrow keys) and the rail fills to it; its detail shows beside the list. */
import { useRef, useState } from 'react';

export interface Step { t: string; d: string; detail: React.ReactNode }

export function StepRail({ steps, label }: { steps: Step[]; label: string }) {
  const [i, setI] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (k: number) => { const n = (k + steps.length) % steps.length; setI(n); refs.current[n]?.focus(); };
  return (
    <div className="sr-wrap">
      <ol className="sr-list" role="tablist" aria-label={label} style={{ ['--p' as string]: (i + 1) / steps.length }}>
        {steps.map((s, k) => (
          <li key={s.t}>
            <button ref={el => { refs.current[k] = el; }} role="tab" aria-selected={k === i} tabIndex={k === i ? 0 : -1}
              className={k <= i ? 'done' : ''} onClick={() => setI(k)}
              onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(k + 1); } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(k - 1); } }}>
              <span className="sr-n">{k + 1}</span>
              <span><b>{s.t}</b><small>{s.d}</small></span>
            </button>
          </li>
        ))}
      </ol>
      <div className="sr-panel" role="tabpanel" key={i}>{steps[i].detail}</div>
    </div>
  );
}
