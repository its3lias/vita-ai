'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp, useColors } from '@/components/AppProvider';
import { Card, Kpi, Legend } from '@/components/ui';
import { Combo } from '@/components/charts';
import { MicButton, Turn, canSpeak, speak, type Cite } from '@/components/chat';
import { CLONE_MATERIAL, cloneFor, clonePerformance, cloneReply } from '@/lib/clone';
import { ctxFor } from '@/lib/brain';
import { fp, initials, money, num } from '@/lib/format';

interface T { id: number; who: string; q: string; answer: string; cites: Cite[]; note?: string; noteKind?: 'warn' | 'lock' }

export default function Clone() {
  const { ds } = useApp();
  const C = useColors();
  const L = ds.org.profile;
  const person = L.clone;
  const lib = cloneFor(ds);
  const ctx = ctxFor(ds);
  const material = CLONE_MATERIAL[L.id];
  const where = useMemo(() => Object.fromEntries(material), [material]);
  const [aud, setAud] = useState(lib.audiences[0].id);
  const [q, setQ] = useState('');
  const [turns, setTurns] = useState<T[]>([]);
  const [thinking, setThinking] = useState(false);
  const [voice, setVoice] = useState(false);
  const [canVoice, setCanVoice] = useState(false);
  const idRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const perf = useMemo(() => clonePerformance(ds), [ds]);

  useEffect(() => setCanVoice(canSpeak()), []);
  useEffect(() => { setAud(lib.audiences[0].id); setTurns([]); }, [L.id, lib.audiences]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [turns.length, thinking]);
  useEffect(() => () => { try { speechSynthesis.cancel(); } catch { /* unsupported */ } }, []);

  const audience = lib.audiences.find(a => a.id === aud) || lib.audiences[0];
  const cite = (pairs: [string, string][]): Cite[] => pairs.map(([type, title]) => ({ title, source: type, type, where: where[type] || '' }));

  function ask(question: string) {
    question = question.trim();
    if (!question || thinking) return;
    setQ(''); setThinking(true);
    try { speechSynthesis.cancel(); } catch { /* unsupported */ }
    const r = cloneReply(ds, question, aud);
    let t: Omit<T, 'id'>;
    if (r.kind === 'answer') t = { who: audience.who, q: question, answer: r.a.answer(ctx, ds), cites: cite(r.a.cites) };
    else if (r.kind === 'guard') t = { who: audience.who, q: question, answer: r.g.answer(ctx), cites: [], note: `Guardrail: ${r.g.topic}. Flagged for ${person.first} to review. Not answered from recorded material.`, noteKind: 'warn' };
    else t = { who: audience.who, q: question, answer: `I haven't covered that in anything I've recorded yet, so I won't guess. I've added it to my list to answer, and you'll hear back from me soon.`, cites: [], note: `Added to "Where the clone was unsure" for ${person.first}.`, noteKind: 'warn' };
    setTimeout(() => { setTurns(x => [...x.slice(-4), { id: idRef.current++, ...t }]); setThinking(false); }, 500 + Math.random() * 300);
  }

  const chips = lib.qa.filter(a => a.audience === aud).slice(0, 3).map(a => a.q);
  const guardChip = L.id === 'smb' ? 'Can you tell me what Derek earns?' : 'I have chest pain when I run. Should I keep training?';
  const smb = L.id === 'smb';

  return (
    <>
      <p className="lead-sub">A voice-queryable clone of {person.name} that answers from {person.first}&apos;s own material, in {person.first}&apos;s voice, around the clock.</p>

      <div className="brain">
        <Card title={`${person.first}'s clone`} right={
          <div className="seg" role="group" aria-label="Who is asking">
            {lib.audiences.map(a => <button key={a.id} className={a.id === aud ? 'on' : ''} aria-pressed={a.id === aud} onClick={() => setAud(a.id)}>{a.label}</button>)}
          </div>}>
          <div className="clone-h">
            <span className="av lg">{initials(person.name)}</span>
            <div>
              <div className="cn-name">{person.name} <span className="cn-role">{person.role}</span></div>
              <div className="cn-live"><span className="pulse" />Available around the clock</div>
            </div>
            {canVoice && (
              <label className="toggle mini">
                <input type="checkbox" checked={voice} onChange={e => setVoice(e.target.checked)} />
                <span className="sw" aria-hidden="true" /><span>Reply by voice</span>
              </label>
            )}
          </div>
          <div className="thread">
            {!turns.length && !thinking && <div className="empty-chat">{smb ? `Ask ${person.first} anything a new hire or the leadership team would.` : `Ask ${person.first} anything a client or an assistant coach would.`}</div>}
            {turns.map(t => (
              <Turn key={t.id} who={t.who} q={t.q} answer={t.answer} cites={t.cites} note={t.note} noteKind={t.noteKind}
                onDone={voice ? () => speak(t.answer, { rate: 1.02 }) : undefined}
                footer={canVoice ? <div className="arow"><button onClick={() => speak(t.answer, { rate: 1.02 })}>Play in {person.first}&apos;s voice</button></div> : null} />
            ))}
            {thinking && <div className="turn"><div className="ta"><span className="thinking">{person.first}&apos;s clone is looking through {person.first}&apos;s material</span></div></div>}
            <div ref={endRef} />
          </div>
          <div className="chips flat">
            {chips.map(c => <button key={c} onClick={() => ask(c)}>{c}</button>)}
            <button onClick={() => ask(guardChip)}>{guardChip}</button>
          </div>
          <form className="askrow chat-in" onSubmit={e => { e.preventDefault(); ask(q); }}>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder={`Ask ${person.first} anything`} aria-label={`Ask ${person.first}'s clone`} autoComplete="off" />
            <MicButton onText={setQ} onDone={ask} />
            <button className="go" type="submit">Ask</button>
          </form>
          <p className="note">Voice playback in this demo uses your browser&apos;s voice. A live clone replies in {person.first}&apos;s own voice.</p>
        </Card>

        <Card title="How it is built" meta="With their consent">
          <div className="srclist-h top">Knows what {person.first} knows</div>
          <ul className="srclist">
            {material.map(([t, w]) => <li key={t}><span className="sn">{t}</span><span className="sw">{w}</span></li>)}
          </ul>
          <div className="srclist-h">Stays in bounds</div>
          <ul className="bounds">
            <li>Looks it up in {person.first}&apos;s material before it answers, with sources attached</li>
            <li>{person.first} chooses what goes in</li>
            <li>Guardrails on {smb ? 'legal, HR and pricing exceptions' : 'medical questions, refunds and billing'}</li>
            <li>Says when it is not sure instead of guessing</li>
          </ul>
        </Card>
      </div>

      <h2 className="sec-h">This month</h2>
      <div className="kpis">
        <Kpi hero label="Questions answered" value={num(perf.questions)} note={smb ? 'by new hires and the team' : 'by clients and the team'} />
        <Kpi label={`Answered without ${person.first}`} value={fp(perf.answeredAlone * 100)} note="the rest were flagged" />
        <Kpi label={`Hours ${person.first} got back`} value={num(perf.hoursSaved)} note={`about ${smb ? 6 : 4} minutes per answer`} />
        <Kpi label="Average reply time" value={`${perf.avgReplySec} sec`} note="day or night" />
      </div>

      <div className="g2e">
        <Card title="Where the clone was unsure" meta="What to record next">
          <div className="tw"><table className="sheet" style={{ minWidth: 0 }}>
            <thead><tr><th>Question</th><th>Asked</th><th>Next step</th></tr></thead>
            <tbody>{perf.unsure.map(u => <tr key={u.q}><td>{u.q}</td><td>{u.asked}</td><td className="wrap">{u.next}</td></tr>)}</tbody>
          </table></div>
          <p className="note">Reviewed with {person.first} each month. New calls and content keep the clone current.</p>
        </Card>
        <Card title="What people ask about" meta={`${num(perf.questions)} questions`}>
          <div className="bars">
            {perf.topics.map(t => (
              <div className="bar" key={t.name}>
                <div className="bt"><span>{t.name}</span><span>{num(t.count)}</span></div>
                <div className="track"><div className="fill" style={{ width: `${(t.count / perf.topics[0].count) * 100}%`, background: 'var(--fg)', opacity: 0.55 }} /></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {smb ? (
        <Card title="New hire ramp" meta={`${num(perf.ramp.newHireQs)} questions from new hires this month`}>
          <div className="cmp">
            <div className="cell"><div className="cl">Days to first closed deal, before the clone</div><div className="cv">{perf.ramp.before}</div></div>
            <div className="cell v"><div className="cl">Days to first closed deal, with the clone</div><div className="cv">{perf.ramp.after}</div></div>
          </div>
          <p className="note">New hires ask {person.first}&apos;s clone instead of waiting for someone to be free, so they ramp in about half the time.</p>
        </Card>
      ) : (
        <Card title="Clone access as its own offer" meta={`${money(perf.offer.price)} a month`}>
          <div className="g2 inner">
            <div className="cmp">
              <div className="cell"><div className="cl">Members</div><div className="cv">{num(perf.offer.members)}</div></div>
              <div className="cell v"><div className="cl">Monthly recurring revenue</div><div className="cv">{money(perf.offer.mrr)}</div></div>
            </div>
            <div>
              <Combo data={perf.offer.trend} line={C['--line']} height={150} series={[{ key: 'members', label: 'Members', color: C['--muted'], opacity: 0.7 }]} />
              <Legend items={[{ label: 'Members, last 6 months', color: 'var(--muted)', opacity: 0.7 }]} />
            </div>
          </div>
          <p className="note">Sold on its own or added to an existing offer to raise what it is worth.</p>
        </Card>
      )}
    </>
  );
}
