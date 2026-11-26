'use client';
/* The three problems, each with a small loop that shows it happening:
   a search that comes up empty in every tool, a new hire's ramp that keeps stalling,
   and the same question landing on one person again and again.
   Loops run only while on screen; under reduced motion each shows its end state. */
import { useEffect, useRef, useState } from 'react';

const TOOLS = [['googledrive', 'Drive'], ['notion', 'Notion'], ['zoom', 'Zoom'], ['gmail', 'Gmail']];

function useOnScreen<T extends Element>() {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, on] as const;
}
const still = () => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 1. Searching three tools, then asking around */
function Scattered({ run }: { run: boolean }) {
  const [step, setStep] = useState(5);
  useEffect(() => {
    if (!run || still()) { setStep(5); return; }
    setStep(0);
    const t = setInterval(() => setStep(s => (s + 1) % 7), 560);
    return () => clearInterval(t);
  }, [run]);
  return (
    <div className="pc pc-scatter" aria-hidden="true">
      <div className="pc-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg><span>refund policy 45 days</span></div>
      <div className="pc-tools">
        {TOOLS.map(([slug, name], i) => (
          <div key={slug} className={`pc-tool ${step === i ? 'look' : ''} ${step > i ? 'miss' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="tool"><img src={`/icons/${slug}.svg`} alt="" width={16} height={16} /></span>
            <small>{step > i ? 'No match' : name}</small>
          </div>
        ))}
      </div>
      <div className={`pc-ask ${step >= 4 ? 'on' : ''}`}>@channel does anyone know where the refund SOP is?</div>
    </div>
  );
}

/* 2. A ramp that stalls every time someone has to be free */
function Ramp({ run }: { run: boolean }) {
  const STOPS = [{ at: 14, w: 'Waiting on Ava' }, { at: 38, w: 'Waiting on ops' }, { at: 61, w: 'Waiting on the founder' }];
  const [p, setP] = useState(100);
  const [wait, setWait] = useState<string | null>(null);
  useEffect(() => {
    if (!run || still()) { setP(72); setWait(null); return; }
    let x = 0, hold = 0, raf = 0, last = performance.now();
    setP(0);
    const tick = (now: number) => {
      const dt = now - last; last = now;
      if (hold > 0) { hold -= dt; if (hold <= 0) setWait(null); }
      else if (x >= 78) { x = 0; setWait(null); }
      else {
        const before = x;
        x += dt * 0.04;
        const stop = STOPS.find(s => before < s.at && x >= s.at);
        if (stop) { x = stop.at; hold = 500; setWait(stop.w); }
        else if (x >= 78) { x = 78; hold = 800; setWait('Month 3, still asking'); }
      }
      setP(x);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  return (
    <div className="pc pc-ramp" aria-hidden="true">
      <div className="pc-track"><i style={{ width: `${p}%` }} />{STOPS.map(s => <b key={s.at} style={{ left: `${s.at}%` }} className={p >= s.at ? 'hit' : ''} />)}<span className="pc-goal">Fully ramped</span></div>
      <div className="pc-weeks"><span>Week 1</span><span>Month 1</span><span>Month 2</span><span>Month 3</span></div>
      <div className={`pc-wait ${wait ? 'on' : ''}`}><span className="pc-clock" />{wait || 'Learning by interrupting people'}</div>
    </div>
  );
}

/* 3. The same question, landing on the same person */
function Repeat({ run }: { run: boolean }) {
  const ASK = ['How do we handle a refund?', 'What payment plans can I offer?', 'How do we handle a refund?', 'Where is the onboarding doc?', 'How do we handle a refund?'];
  const WHO = ['Jay', 'Dani', 'Marcus', 'Chris', 'Sam'];
  const [n, setN] = useState(14);
  useEffect(() => {
    if (!run || still()) { setN(14); return; }
    setN(1);
    const t = setInterval(() => setN(x => (x >= 14 ? 1 : x + 1)), 300);
    return () => clearInterval(t);
  }, [run]);
  const shown = Array.from({ length: Math.min(3, n) }, (_, k) => n - 1 - k);
  return (
    <div className="pc pc-repeat" aria-hidden="true">
      <div className="pc-person"><span className="av">AR</span><div><b>Alex, head coach</b><small>{n} questions today</small></div><em className={n > 9 ? 'hot' : ''}>{n}</em></div>
      <ul className="pc-dms">
        {shown.map((k, i) => <li key={k} className={i === 0 ? 'new' : ''}><b>{WHO[k % WHO.length]}</b>{ASK[k % ASK.length]}</li>)}
      </ul>
    </div>
  );
}

export function ProblemCards() {
  const [ref, on] = useOnScreen<HTMLDivElement>();
  return (
    <div className="s-three pc-three" ref={ref}>
      <div><Scattered run={on} /><h3>Knowledge is scattered</h3><p>The answer exists somewhere. Finding it means searching three tools and then asking around anyway.</p></div>
      <div><Ramp run={on} /><h3>New hires take months to ramp</h3><p>They learn by interrupting people, because how things really get done was never written down in one place.</p></div>
      <div><Repeat run={on} /><h3>Your best people repeat themselves</h3><p>The people who know the most spend their day answering the same questions instead of doing the work only they can do.</p></div>
    </div>
  );
}
