'use client';
/* Follow one question from the moment it is asked to the answer, one stage at a time.
   It plays once when it comes into view; Replay runs it again. Under reduced motion every stage shows at once. */
import { useEffect, useRef, useState } from 'react';

const STAGES = [
  { t: 'Asked', body: <p className="qt-q"><small>Ava, Sales, by voice</small>What payment plans can I offer a client who says it&apos;s too much today?</p> },
  { t: 'Permission check', body: <ul className="qt-perm"><li className="ok">Pricing guide <span>Sales can see</span></li><li className="ok">Sales call recordings <span>Sales can see</span></li><li className="no">Monthly P&amp;L <span>Leadership only, skipped</span></li></ul> },
  { t: 'Search your material', body: <ul className="qt-hits"><li><b>Pricing and payment plan guide</b><em>Drive, section 3</em></li><li><b>Call with a client who said yes on a plan</b><em>Zoom, 14:20</em></li><li><b>#deal-desk thread on split payments</b><em>Slack</em></li></ul> },
  { t: 'Answer with sources', body: <div className="qt-a"><p>Offer the three-payment plan: a third today, the rest at 30 and 60 days. Offer it before any discount, the way it was handled on the call that closed last week.</p><div className="qt-src"><span>1 Pricing guide</span><span>2 Client call, 14:20</span><span>3 #deal-desk</span></div></div> },
];

export function QuestionTrace() {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(STAGES.length);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current; if (!el) return;
    let timers: number[] = [];
    const play = () => { timers.forEach(clearTimeout); setN(0); timers = STAGES.map((_, i) => window.setTimeout(() => setN(i + 1), 300 + i * 1100)); };
    if (run > 0) { play(); return () => timers.forEach(clearTimeout); }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { play(); io.disconnect(); } }, { threshold: 0.45 });
    setN(0);
    io.observe(el);
    return () => { io.disconnect(); timers.forEach(clearTimeout); };
  }, [run]);
  return (
    <div className="qt" ref={ref}>
      <ol className="qt-rail" style={{ ['--p' as string]: n / STAGES.length }}>
        {STAGES.map((s, i) => <li key={s.t} className={i < n ? 'on' : ''}><span>{i + 1}</span>{s.t}</li>)}
      </ol>
      <div className="qt-stages">
        {STAGES.map((s, i) => <div key={s.t} className={`qt-st ${i < n ? 'on' : ''}`} aria-hidden={i >= n || undefined}><small>{s.t}</small>{s.body}</div>)}
      </div>
      <button className="sbtn qt-replay" onClick={() => setRun(r => r + 1)} disabled={n < STAGES.length}>Replay the question</button>
    </div>
  );
}
