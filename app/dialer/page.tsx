'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCrm, DealPanel } from '@/components/crm';
import { Card, Kpi, Seg } from '@/components/ui';
import { daysBetween, type Deal } from '@/lib/crm';
import { initials, money, num } from '@/lib/format';

type Phase = 'idle' | 'dialing' | 'ringing' | 'live' | 'voicemail' | 'done';
type Mode = 'manual' | 'ai';
interface Line { who: 'agent' | 'them' | 'rep'; text: string }

function rand(seed: string) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function Dialer() {
  const crm = useCrm();
  const { ds, today } = crm;
  const smb = ds.org.profile.id === 'smb';
  const [mode, setMode] = useState<Mode>('manual');
  const [done, setDone] = useState<string[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [secs, setSecs] = useState(0);
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [stats, setStats] = useState({ dials: 0, connects: 0, booked: 0, talk: 0 });
  const [panel, setPanel] = useState<string | null>(null);
  const closePanel = useCallback(() => setPanel(null), []);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const aiRun = useRef(false);

  useEffect(() => { try { const id = new URLSearchParams(location.search).get('id'); if (id) setFocus(id); } catch { /* ignore */ } }, []);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => () => clear(), []);
  const later = (ms: number, f: () => void) => { timers.current.push(setTimeout(f, ms)); };

  // Queue: open deals the Lead Scorer ranks highest, skipping anyone already called this session
  const queue = useMemo(() => crm.deals
    .filter(d => ['lead', 'booked', 'held', 'proposal'].includes(d.stage) && !done.includes(d.id) && !(d.stage === 'booked' && !d.activities.some(a => a.kind === 'noshow')))
    .sort((a, b) => crm.scores[b.id].score - crm.scores[a.id].score), [crm.deals, crm.scores, done]);
  const current: Deal | undefined = (focus && queue.find(d => d.id === focus)) || queue[0];

  useEffect(() => {
    if (phase !== 'live') return;
    const t = setInterval(() => setSecs(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const script = (d: Deal): Line[] => {
    const f = d.name.split(' ')[0], org = ds.org.name;
    const closer = (ds.reps.find(r => r.role === 'closer')!.name).split(' ')[0];
    return smb ? [
      { who: 'agent', text: `Hi ${f}, this is the scheduling assistant for ${org}. You asked about pricing for ${d.company || 'your team'}. Is now a bad time?` },
      { who: 'them', text: 'No, now is fine. We are mostly trying to figure out timing.' },
      { who: 'agent', text: 'Makes sense. What has to be true by the end of the quarter for this to be a win?' },
      { who: 'them', text: 'Getting new sites live in three weeks instead of six.' },
      { who: 'agent', text: `That is exactly what ${closer} works on. Does Thursday at 11 work for 30 minutes with ${closer}?` },
      { who: 'them', text: 'Thursday at 11 works.' },
      { who: 'agent', text: 'Booked. You will get the invite and a short case study in a minute.' },
    ] : [
      { who: 'agent', text: `Hey ${f}, it's the assistant from ${org}. You checked out the program earlier, got a quick minute?` },
      { who: 'them', text: 'Yeah, sure.' },
      { who: 'agent', text: 'What is the one thing you want to change in the next 90 days?' },
      { who: 'them', text: 'Honestly just lose the weight and stick with it this time.' },
      { who: 'agent', text: `Totally doable. The next step is a short call with ${closer} to build the plan. Tomorrow at 11 or 4?` },
      { who: 'them', text: '4 works.' },
      { who: 'agent', text: `Done. You will get a confirmation text now. Talk soon, ${f}.` },
    ];
  };

  function dial(d = current, m: Mode = mode) {
    if (!d) return;
    clear(); setSecs(0); setLines([]); setNotes('');
    setPhase('dialing'); setStats(s => ({ ...s, dials: s.dials + 1 }));
    const answers = rand(d.id + done.length) < 0.3 + crm.scores[d.id].score / 220;
    later(1100, () => setPhase('ringing'));
    later(answers ? 2600 + rand(d.id) * 1500 : 5200, () => {
      if (!answers) { setPhase('voicemail'); return; }
      setPhase('live'); setStats(s => ({ ...s, connects: s.connects + 1 }));
      if (m === 'ai') {
        const sc = script(d);
        sc.forEach((l, i) => later(1500 * (i + 1), () => setLines(x => [...x, l])));
        later(1500 * (sc.length + 1), () => finish(d, 'booked', 'AI dialer booked the call', true));
      }
    });
  }

  function finish(d: Deal, outcome: 'booked' | 'follow' | 'lost' | 'noanswer' | 'voicemail', note = '', ai = false) {
    clear();
    const talk = phase === 'live' || ai ? Math.max(secs, ai ? 64 : 0) : 0;
    const who = ai ? 'AI dialer' : 'You';
    const text = {
      booked: `${smb ? 'Meeting' : 'Call'} booked on the phone${note ? `. ${note}` : ''}`,
      follow: `Connected. Follow up needed${note ? `: ${note}` : ''}`,
      lost: `Connected. Not interested${note ? `: ${note}` : ''}`,
      noanswer: 'No answer',
      voicemail: 'No answer. Left the voicemail drop',
    }[outcome];
    crm.note(d.id, 'call', `${text}${talk ? ` (${mmss(talk)})` : ''}`);
    crm.send(d.id, { dir: 'out', channel: 'call', text, by: who, duration: talk ? Math.max(1, Math.round(talk / 60)) : undefined });
    if (outcome === 'booked') {
      const t = new Date(today + 'T00:00:00'); t.setDate(t.getDate() + 1);
      const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
      const closer = ds.reps.filter(r => r.role === 'closer')[0].name;
      crm.book(d.id, { date: iso, time: smb ? '11:00' : '16:00', closer });
      setStats(s => ({ ...s, booked: s.booked + 1 }));
    }
    if (outcome === 'lost') crm.move(d.id, 'lost', note || 'Not interested on the phone');
    setStats(s => ({ ...s, talk: s.talk + talk }));
    setPhase('done');
    setDone(x => [...x, d.id]);
    setFocus(null);
  }

  // AI mode keeps working through the queue on its own until you stop it
  useEffect(() => {
    if (mode !== 'ai' || !aiRun.current) return;
    if (phase === 'done') { const t = setTimeout(() => current && dial(current, 'ai'), 1400); return () => clearTimeout(t); }
    if (phase === 'voicemail') { const t = setTimeout(() => current && finish(current, 'voicemail', '', true), 1200); return () => clearTimeout(t); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, phase, current?.id]);
  const startAi = () => { aiRun.current = true; setMode('ai'); if (phase === 'idle' || phase === 'done') dial(current, 'ai'); };
  const stopAi = () => { aiRun.current = false; clear(); setPhase('idle'); };

  const sc = current ? crm.scores[current.id] : null;
  const lastTouch = current ? current.activities.reduce((m, a) => (a.date > m ? a.date : m), current.created) : '';

  return (
    <>
      <div className="kpis">
        <Kpi hero label="Dials this session" value={num(stats.dials)} note={mode === 'ai' ? 'AI dialer' : 'you'} />
        <Kpi label="Connects" value={num(stats.connects)} note={stats.dials ? `${Math.round((stats.connects / stats.dials) * 100)}% connect rate` : 'none yet'} />
        <Kpi label={smb ? 'Meetings booked' : 'Calls booked'} value={num(stats.booked)} note="added to the calendar" />
        <Kpi label="In the queue" value={num(queue.length)} note="ranked by Lead Scorer" />
      </div>

      <div className="dialer">
        <Card title="Call queue" meta="Highest score first">
          <ol className="dq">
            {queue.slice(0, 30).map(d => (
              <li key={d.id}><button className={current?.id === d.id ? 'on' : ''} onClick={() => phase !== 'live' && phase !== 'dialing' && phase !== 'ringing' && setFocus(d.id)}>
                <span className={`score s-${crm.scores[d.id].label.toLowerCase()}`}>{crm.scores[d.id].score}</span>
                <span className="dq-m"><b>{d.name}</b><span>{smb ? d.company : d.source} · {crm.stages.find(s => s.id === d.stage)?.label}</span></span>
              </button></li>
            ))}
            {!queue.length && <li className="empty">Queue is empty. Nice work.</li>}
          </ol>
        </Card>

        <Card title={mode === 'ai' ? 'AI dialer' : 'Power dialer'} right={<Seg label="Who dials" value={mode} onChange={v => { stopAi(); setMode(v); }} options={[{ id: 'manual', label: 'You dial' }, { id: 'ai', label: 'AI dials' }]} />}>
          {current ? (
            <div className="call">
              <div className="call-h">
                <span className="av lg">{initials(current.name)}</span>
                <div>
                  <h2>{current.name}</h2>
                  <div className="role">{smb ? [current.title, current.company].filter(Boolean).join(', ') : current.source} · <span className="mono">{current.phone}</span></div>
                </div>
                {sc && <span className={`score big s-${sc.label.toLowerCase()}`}>{sc.score} {sc.label}</span>}
              </div>
              <div className="call-why">{sc?.reasons.join(' · ')}{lastTouch ? ` · last touch ${daysBetween(lastTouch, today) === 0 ? 'today' : `${daysBetween(lastTouch, today)}d ago`}` : ''} · {money(current.value)}</div>

              <div className={`call-state p-${phase}`}>
                {phase === 'idle' && <span>Ready. Calling from a local number.</span>}
                {phase === 'dialing' && <span className="thinking">Dialing</span>}
                {phase === 'ringing' && <span className="thinking">Ringing</span>}
                {phase === 'live' && <span><i className="pulse" /> Connected · {mmss(secs)}{mode === 'ai' ? ' · AI is talking, recording on' : ' · recording on'}</span>}
                {phase === 'voicemail' && <span>No answer. Voicemail picked up.</span>}
                {phase === 'done' && <span>Logged to the CRM. Next up below.</span>}
              </div>

              {mode === 'ai' && lines.length > 0 && (
                <div className="transcript">{lines.map((l, i) => <div key={i} className={`tl ${l.who}`}><b>{l.who === 'agent' ? 'AI' : current.name.split(' ')[0]}</b> {l.text}</div>)}</div>
              )}

              {mode === 'manual' ? (
                <>
                  <div className="call-b">
                    {(phase === 'idle' || phase === 'done') && <button className="go big" onClick={() => dial()}>Call {current.name.split(' ')[0]}</button>}
                    {(phase === 'dialing' || phase === 'ringing') && <button className="sbtn" onClick={() => finish(current, 'noanswer')}>Hang up</button>}
                    {phase === 'voicemail' && <><button className="sbtn pri" onClick={() => finish(current, 'voicemail')}>Drop voicemail</button><button className="sbtn" onClick={() => finish(current, 'noanswer')}>Skip</button></>}
                  </div>
                  {phase === 'live' && (
                    <>
                      <textarea className="call-notes" value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Notes from the call" />
                      <div className="dispo">
                        <button className="sbtn pri" onClick={() => finish(current, 'booked', notes)}>{smb ? 'Booked a meeting' : 'Booked a call'}</button>
                        <button className="sbtn" onClick={() => finish(current, 'follow', notes)}>Follow up</button>
                        <button className="sbtn" onClick={() => finish(current, 'lost', notes)}>Not interested</button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="call-b">
                  {aiRun.current ? <button className="sbtn" onClick={stopAi}>Stop the AI dialer</button> : <button className="go big" onClick={startAi}>Let AI work the queue</button>}
                  <span className="hint">The AI calls in order, books who it can, drops voicemail on the rest, and logs every call.</span>
                </div>
              )}
              <button className="linkish" onClick={() => setPanel(current.id)}>Open deal</button>
            </div>
          ) : <p className="note">Nobody left to call.</p>}
          <p className="note">Calls are simulated in this demo. Nothing is dialed.</p>
        </Card>
      </div>
      <DealPanel crm={crm} id={panel} onClose={closePanel} />
    </>
  );
}
