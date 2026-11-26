'use client';
/* Pieces shared by the Company Brain and AI Clone chats. */
import { useEffect, useRef, useState } from 'react';

/** Reveals text a few characters at a time. Returns what to show and a way to finish now. */
export function useTypewriter(text: string, speed = 2) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!text) { setShown(0); return; }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(text.length); return; }
    setShown(0);
    const t = setInterval(() => setShown(n => { if (n >= text.length) { clearInterval(t); return n; } return Math.min(text.length, n + speed); }), 16);
    return () => clearInterval(t);
  }, [text, speed]);
  return { shown: text.slice(0, shown), done: shown >= text.length, finish: () => setShown(text.length) };
}

/* Minimal typing for the browser Web Speech API (Chrome, Edge, Safari). */
interface SpeechRec { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null; onerror: (() => void) | null; }
type SpeechCtor = new () => SpeechRec;
const recCtor = () => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
};

/** Mic button: fills the input as you talk, then sends. Hidden where the browser cannot listen. */
export function MicButton({ onText, onDone }: { onText: (t: string) => void; onDone: (t: string) => void }) {
  const [can, setCan] = useState(false);
  const [on, setOn] = useState(false);
  const rec = useRef<SpeechRec | null>(null);
  const last = useRef('');
  useEffect(() => setCan(!!recCtor()), []);
  if (!can) return null;
  const toggle = () => {
    if (on) { rec.current?.stop(); return; }
    const C = recCtor(); if (!C) return;
    const r = new C();
    r.lang = 'en-US'; r.interimResults = true; r.continuous = false;
    r.onresult = e => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; last.current = t; onText(t); };
    r.onend = () => { setOn(false); if (last.current.trim()) onDone(last.current); last.current = ''; };
    r.onerror = () => setOn(false);
    rec.current = r; setOn(true); r.start();
  };
  return (
    <button type="button" className={`ibtn ${on ? 'on' : ''}`} onClick={toggle} title="Ask by voice" aria-label="Ask by voice">
      <svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
    </button>
  );
}

/** Reads text aloud with the browser's voice. */
export function speak(text: string, opts: { rate?: number; pitch?: number } = {}) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\n+/g, '. '));
    u.rate = opts.rate ?? 1; u.pitch = opts.pitch ?? 1;
    speechSynthesis.speak(u);
  } catch { /* unsupported */ }
}
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export interface Cite { title: string; source: string; type: string; where: string }

export function Sources({ cites }: { cites: Cite[] }) {
  if (!cites.length) return null;
  return (
    <div className="cites">
      <div className="cites-h">Sources</div>
      <ol>
        {cites.map((c, i) => (
          <li key={i}><span className="cn">{i + 1}</span><span className="ct">{c.title}</span><span className="cw">{c.type} · {c.where}</span></li>
        ))}
      </ol>
    </div>
  );
}

/** One question and its answer, typed out. */
export function Turn({ who, q, answer, steps, cites, note, noteKind, locked, footer, onDone }: {
  who: string; q: string; answer: string; steps?: string[]; cites: Cite[]; note?: string; noteKind?: 'warn' | 'lock'; locked?: boolean; footer?: React.ReactNode; onDone?: () => void;
}) {
  const tw = useTypewriter(answer);
  const done = tw.done;
  const notified = useRef(false);
  useEffect(() => { if (done && !notified.current) { notified.current = true; onDone?.(); } }, [done, onDone]);
  return (
    <div className="turn">
      <div className="tq"><span className="tw">{who}</span>{q}</div>
      <div className={`ta ${locked ? 'locked' : ''}`} onClick={() => !done && tw.finish()}>
        <div className="tt">{tw.shown}{!done && <span className="caret" />}</div>
        {done && steps && steps.length > 0 && <ol className="steps">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
        {done && note && <div className={`tnote ${noteKind || ''}`}>{note}</div>}
        {done && <Sources cites={cites} />}
        {done && footer}
      </div>
    </div>
  );
}
