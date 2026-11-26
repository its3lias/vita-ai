'use client';
/* The page's dealt moment: a statement that lights up word by word while its own section passes through the screen.
   Native scroll only; under reduced motion every word is lit. */
import { useEffect, useRef, useState } from 'react';

export function LightStatement({ text, lead }: { text: string; lead?: string }) {
  const ref = useRef<HTMLElement>(null);
  const words = text.split(' ');
  const [lit, setLit] = useState(words.length);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = innerHeight;
      // 0 when the section's top reaches the bottom of the screen, 1 once its middle passes the top third
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.55 + r.height * 0.5)));
      setLit(Math.round(p * words.length));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [words.length]);
  return (
    <section ref={ref} className="s-sec s-light">
      {lead && <small className="s-kick">{lead}</small>}
      <p className="s-light-t">{words.map((w, i) => <span key={i} className={i < lit ? 'on' : ''}>{w} </span>)}</p>
    </section>
  );
}
