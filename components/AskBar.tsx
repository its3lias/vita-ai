'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useApp } from './AppProvider';
import { channelBySlug, repById } from '@/lib/metrics';
import { buildContext, fallbackAnswer } from '@/lib/ask';

/* Minimal typing for the browser Web Speech API (Chrome, Edge, Safari). */
interface SpeechRec { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null; onerror: (() => void) | null; }
type SpeechCtor = new () => SpeechRec;

export function AskBar() {
  const { ds, days } = useApp();
  const path = usePathname() || '/';
  const [q, setQ] = useState('');
  const [asked, setAsked] = useState('');
  const [answer, setAnswer] = useState('');
  const [shown, setShown] = useState(0); // characters revealed by the typing animation
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [canTalk, setCanTalk] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const rec = useRef<SpeechRec | null>(null);
  const qRef = useRef('');
  qRef.current = q;
  const askId = useRef(0);

  // Type the answer out. Click the answer to show it all at once.
  useEffect(() => {
    if (!answer) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(answer.length); return; }
    setShown(0);
    const t = setInterval(() => setShown(n => { if (n >= answer.length) { clearInterval(t); return n; } return Math.min(answer.length, n + 2); }), 16);
    return () => clearInterval(t);
  }, [answer]);
  const typing = !!answer && shown < answer.length;

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    setCanTalk(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    setCanSpeak('speechSynthesis' in window);
  }, []);

  const LP = ds.org.profile;
  const chips = (() => {
    const ch = path.startsWith('/channels/') ? channelBySlug(ds, path.split('/')[2]) : undefined;
    const rep = path.startsWith('/team/') ? repById(ds, path.split('/')[2]) : undefined;
    if (rep) return [`How is ${rep.name.split(' ')[0]} doing?`, 'Who on the team is behind?', 'What should I fix first?'];
    if (ch) return [`How is ${ch.name.toLowerCase()} performing?`, ch.id === 'ads' ? `What is my real cost per lead on ${LP.platform}?` : 'Which campaign is my best?', 'Which campaign should I cut?'];
    if (path.startsWith('/team')) return [`Who is my best ${LP.labels.closer.toLowerCase()}?`, `Which ${LP.labels.setter} is below target?`, 'What is my close rate?'];
    if (path.startsWith('/attribution')) return [`What is my real cost per lead on ${LP.platform}?`, 'Cash vs revenue?', 'Which channel should get more budget?'];
    if (path.startsWith('/sources')) return ['What should I fix first?', 'What is my show rate?', 'Where did revenue come from?'];
    return ['What should I fix first?', 'Where did revenue come from?', `What is my real cost per lead on ${LP.platform}?`, 'Who on the team is behind?'];
  })();

  async function ask(question: string) {
    question = question.trim();
    if (!question || loading) return;
    const id = ++askId.current;
    setAsked(question); setAnswer(''); setShown(0); setLoading(true);
    try { speechSynthesis.cancel(); } catch { /* unsupported */ }
    // The built-in answer comes from the same data on screen. The server only answers if a model key is set.
    const local = fallbackAnswer(ds, days, question);
    const beat = new Promise(r => setTimeout(r, 450 + Math.random() * 250));
    let text = local;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, context: buildContext(ds, days) }), signal: ctrl.signal });
      clearTimeout(timer);
      const json = await res.json();
      if (json.source === 'model' && json.answer) text = json.answer;
    } catch { /* offline or slow: the built-in answer is fine */ }
    await beat;
    if (id !== askId.current) return;
    setAnswer(text); setLoading(false);
  }

  function toggleMic() {
    if (listening) { rec.current?.stop(); return; }
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = 'en-US'; r.interimResults = true; r.continuous = false;
    const base = q ? q.trim() + ' ' : '';
    r.onresult = e => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setQ(base + text);
    };
    r.onend = () => { setListening(false); if (qRef.current.trim()) ask(qRef.current); };
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }

  function speak() {
    try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(answer)); } catch { /* unsupported */ }
  }

  return (
    <div className="ask">
      <div className="askrow">
        <span className="spark" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg></span>
        <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && ask(q)} autoComplete="off"
          placeholder="Ask about your numbers" aria-label="Ask Vita" />
        {canTalk && (
          <button className={`ibtn ${listening ? 'on' : ''}`} onClick={toggleMic} title="Ask by voice" aria-label="Ask by voice">
            <svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
          </button>
        )}
        <button className="go" onClick={() => ask(q)}>Ask</button>
      </div>
      <div className="chips">{chips.map(c => <button key={c} onClick={() => { setQ(c); ask(c); }}>{c}</button>)}</div>
      {asked && (
        <div className="ans">
          <div className="aq">{asked}</div>
          <div className={`at ${typing ? 'typing' : ''}`} onClick={() => typing && setShown(answer.length)}>
            {loading ? <span className="thinking">Reading your data</span> : <>{answer.slice(0, shown)}{typing && <span className="caret" />}</>}
          </div>
          {!loading && answer && canSpeak && <div className={`arow ${typing ? 'dim' : ''}`}><button onClick={speak}>Read aloud</button><button onClick={() => { setAsked(''); setAnswer(''); }}>Clear</button></div>}
        </div>
      )}
    </div>
  );
}
