'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ADMIN_ROLE } from '@/lib/access';
import { useApp } from '@/components/AppProvider';
import { Card } from '@/components/ui';
import { MicButton, Turn, type Cite } from '@/components/chat';
import { brainFor, canSee, ctxFor, isCrmQuestion, matchAnswer, type KSource } from '@/lib/brain';
import { fallbackAnswer } from '@/lib/ask';

interface T { id: number; role: string; q: string; answer: string; steps?: string[]; cites: Cite[]; note?: string; noteKind?: 'warn' | 'lock'; locked?: boolean }

export default function Brain() {
  const { ds, role: me } = useApp();
  const L = ds.org.profile;
  // Leadership can preview any team's assistant; everyone else only gets their own
  const admin = me === ADMIN_ROLE;
  const lib = brainFor(ds);
  const ctx = ctxFor(ds);
  const [role, setRole] = useState(admin ? L.roles[0] : me);
  const [q, setQ] = useState('');
  const [turns, setTurns] = useState<T[]>([]);
  const [thinking, setThinking] = useState(false);
  const idRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const src = useMemo(() => Object.fromEntries(lib.sources.map(s => [s.id, s])), [lib]);

  useEffect(() => { setRole(admin ? L.roles[0] : me); setTurns([]); }, [L.id, L.roles, admin, me]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [turns.length, thinking]);

  const cite = (pairs: [string, string][]): Cite[] => pairs.map(([id, title]) => ({ title, source: src[id]?.name || id, type: src[id]?.type || '', where: src[id]?.where || '' }));
  const rolesText = (r: string[] | 'all') => (r === 'all' ? 'everyone' : r.join(', '));

  function resolve(question: string): Omit<T, 'id' | 'role' | 'q'> {
    const m = matchAnswer(ds, question);
    if (m && canSee(m.roles, role)) return { answer: m.answer(ctx), steps: m.steps?.(ctx), cites: cite(m.cites) };
    if (m) {
      const names = [...new Set(m.cites.map(([id]) => src[id]?.name).filter(Boolean))];
      return {
        answer: `I can't answer that for the ${role} team. It comes from ${names.join(' and ')}, which only ${rolesText(m.roles)} can see.`,
        note: `Permissions are set per role. Ask someone in ${rolesText(m.roles)}, or switch roles to see the full answer.`, noteKind: 'lock', locked: true, cites: [],
      };
    }
    if (isCrmQuestion(ds, question)) {
      const crm = src.crm as KSource;
      if (canSee(crm.roles, role)) return { answer: fallbackAnswer(ds, 30, question), cites: [{ title: 'Last 30 days, updated a few seconds ago', source: crm.name, type: crm.type, where: crm.where }] };
      return { answer: `Live sales numbers are not shared with the ${role} team.`, note: `Only ${rolesText(crm.roles)} can see CRM and tracking numbers.`, noteKind: 'lock', locked: true, cites: [] };
    }
    const sug = lib.qa.filter(a => canSee(a.roles, role)).slice(0, 2).map(a => `"${a.q}"`).join(' or ');
    return { answer: `I could not find that in ${ds.org.name}'s material yet. It will show up here once it is recorded or written down. Try ${sug}.`, cites: [] };
  }

  function ask(question: string) {
    question = question.trim();
    if (!question || thinking) return;
    setQ(''); setThinking(true);
    try { speechSynthesis.cancel(); } catch { /* unsupported */ }
    const r = resolve(question);
    setTimeout(() => { setTurns(t => [...t.slice(-5), { id: idRef.current++, role, q: question, ...r }]); setThinking(false); }, 450 + Math.random() * 300);
  }

  const visible = lib.sources.filter(s => canSee(s.roles, role));
  const hidden = lib.sources.filter(s => !canSee(s.roles, role));
  const allowedQs = lib.qa.filter(a => canSee(a.roles, role)).slice(0, 3);
  const lockedQ = lib.qa.find(a => !canSee(a.roles, role));
  const chips = [...allowedQs.map(a => a.q), ...(lockedQ ? [lockedQ.q] : [])];

  return (
    <>
      <p className="lead-sub">One place that knows what {ds.org.name} knows. It answers from your own docs, SOPs, calls and data, with the sources attached, and each team only sees what it should.</p>
      <div className="brain">
        <Card title={`${role} assistant`} right={<span className="m">Sees {role === 'Leadership' ? 'everything' : `${role} data only`}</span>}>
          {admin && <div className="seg role-seg" role="group" aria-label="Preview as">
            {L.roles.map(r => <button key={r} className={r === role ? 'on' : ''} aria-pressed={r === role} onClick={() => setRole(r)}>{r}</button>)}
          </div>}
          <div className="thread">
            {!turns.length && !thinking && <div className="empty-chat">Ask anything about how {ds.org.name} works. Type or use the mic.</div>}
            {turns.map(t => <Turn key={t.id} who={`Asked by ${t.role}`} q={t.q} answer={t.answer} steps={t.steps} cites={t.cites} note={t.note} noteKind={t.noteKind} locked={t.locked} />)}
            {thinking && <div className="turn"><div className="ta"><span className="thinking">Searching {visible.length} sources</span></div></div>}
            <div ref={endRef} />
          </div>
          <div className="chips flat">{chips.map(c => <button key={c} onClick={() => ask(c)}>{c}</button>)}</div>
          <form className="askrow chat-in" onSubmit={e => { e.preventDefault(); ask(q); }}>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Ask anything about how we work" aria-label="Ask the Company Brain" autoComplete="off" />
            <MicButton onText={setQ} onDone={ask} />
            <button className="go" type="submit">Ask</button>
          </form>
        </Card>

        <Card title="What this assistant can see" meta={`${visible.length} of ${lib.sources.length} sources`}>
          <ul className="srclist">
            {visible.map(s => <li key={s.id}><span className="sn">{s.name}</span><span className="sw">{s.type} · {s.where}</span></li>)}
          </ul>
          {hidden.length > 0 && <>
            <div className="srclist-h">Not visible to {role}</div>
            <ul className="srclist off">
              {hidden.map(s => <li key={s.id}><span className="sn">{s.name}</span><span className="sw">{s.roles === 'all' ? '' : s.roles.join(', ')}</span></li>)}
            </ul>
          </>}
          <p className="note">Private to {ds.org.name}. Never used to train public models.</p>
        </Card>
      </div>
    </>
  );
}
