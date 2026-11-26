'use client';
import Link from 'next/link';
import { IconChevronLeft } from '@/components/icons';
import { useRef, useState } from 'react';
import { Card, Kpi, Seg } from '@/components/ui';
import { useCrm } from '@/components/crm';
import { ApprovalCard, LiveFeed, agentInitials, useAgents } from '@/components/agents';
import { useTypewriter } from '@/components/chat';
import { askAgent } from '@/lib/agents';
import type { Autonomy } from '@/lib/crm';
import { num } from '@/lib/format';

function Answer({ text }: { text: string }) {
  const tw = useTypewriter(text, 3);
  return <div className="post-l pre" onClick={() => !tw.done && tw.finish()}>{tw.shown}{!tw.done && <span className="caret" />}</div>;
}

export default function AgentPage({ params }: { params: { id: string } }) {
  const crm = useCrm();
  const team = useAgents(crm);
  const a = team.byId[params.id];
  const [q, setQ] = useState('');
  const [jobs, setJobs] = useState<{ id: number; q: string; a: string }[]>([]);
  const idRef = useRef(0);
  if (!a) return <div className="empty">That agent does not exist. <Link href="/agents">Back to the AI Team</Link></div>;

  const st = team.stats[a.id];
  const mode: Autonomy = crm.edits.autonomy[a.id] || 'approval';
  const pending = team.pending.filter(p => p.agent === a.id);
  const ask = (e?: React.FormEvent) => {
    e?.preventDefault();
    const question = q.trim();
    if (!question) return;
    setQ('');
    setJobs(j => [...j.slice(-3), { id: idRef.current++, q: question, a: askAgent(crm.ds, a.id, question, crm.deals, crm.scores, crm.today) }]);
  };

  return (
    <>
      <Link href="/agents" className="back"><IconChevronLeft size={14} />AI Team</Link>
      <div className="rephead">
        <span className="av lg ag">{agentInitials(a.name)}</span>
        <div><h2>{a.name}</h2><div className="role">{a.role} · {a.trigger}</div></div>
        <div className="peers">{team.agents.map(x => <Link key={x.id} href={`/agents/${x.id}`} className={x.id === a.id ? 'on' : ''}>{x.name}</Link>)}</div>
      </div>

      <div className="kpis">
        <Kpi hero label={st.label.charAt(0).toUpperCase() + st.label.slice(1)} value={st.value} note="last 30 days" />
        <Kpi label="Actions taken" value={num(st.actions)} note="last 30 days" />
        <Kpi label="Hours given back" value={num(Math.round((st.actions * a.minutesEach) / 60))} note={`about ${a.minutesEach} min each`} />
        <Kpi label="Waiting on you" value={num(pending.length)} note={pending.length ? 'see below' : 'nothing to approve'} />
      </div>

      <div className="brain">
        <Card title="Its job">
          <p className="agent-job">{a.job}</p>
          <dl className="dr-facts">
            <dt>Runs</dt><dd>{a.trigger}</dd>
            <dt>Works in</dt><dd>{a.tools.join(', ')}</dd>
            <dt>Never does</dt><dd>Anything it cannot undo without asking first</dd>
          </dl>
          <div className="field"><span className="lbl">How much it does on its own</span>
            <Seg label="Autonomy" value={mode} onChange={v => crm.setAutonomy(a.id, v)} options={[{ id: 'suggest', label: 'Suggest only' }, { id: 'approval', label: 'Ask before acting' }, { id: 'auto', label: 'Act on its own' }]} />
            <small className="hint">{mode === 'auto' ? 'Acts on its own, and still asks before anything it cannot undo.' : mode === 'suggest' ? 'Only suggests. A person does every action.' : 'Does the routine work, asks before anything bigger.'}</small>
          </div>
          <div className="srclist-h">Give it a job</div>
          {jobs.map(j => <div key={j.id} className="job"><div className="tq"><span className="tw">You</span>{j.q}</div><Answer text={j.a} /></div>)}
          <form className="askrow chat-in" onSubmit={ask}>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder={`Ask ${a.name} to do something`} aria-label={`Ask ${a.name}`} autoComplete="off" />
            <button className="go" type="submit">Send</button>
          </form>
        </Card>
        <div className="stack">
          {pending.length > 0 && <Card title="Waiting on you">{pending.map(p => <ApprovalCard key={p.id} p={p} team={team} />)}</Card>}
          <Card title="Recent work"><LiveFeed crm={crm} team={team} agent={a.id} limit={10} /></Card>
        </div>
      </div>
    </>
  );
}
