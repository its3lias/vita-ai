'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, Kpi } from '@/components/ui';
import { useCrm } from '@/components/crm';
import { ApprovalCard, LiveFeed, agentInitials, useAgents } from '@/components/agents';
import { useTypewriter } from '@/components/chat';
import { askAgent, postsFor } from '@/lib/agents';
import { num } from '@/lib/format';

interface Mention { id: number; agent: string; q: string; a: string }

function Typed({ text }: { text: string }) {
  const tw = useTypewriter(text, 3);
  return <div className="post-l pre" onClick={() => !tw.done && tw.finish()}>{tw.shown}{!tw.done && <span className="caret" />}</div>;
}

export default function AiTeam() {
  const crm = useCrm();
  const team = useAgents(crm);
  const { ds } = crm;
  const posts = useMemo(() => postsFor(ds, crm.deals, crm.scores, crm.today), [ds, crm.deals, crm.scores, crm.today]);
  const [to, setTo] = useState('analyst');
  const [q, setQ] = useState('');
  const [mentions, setMentions] = useState<Mention[]>([]);
  const [thinking, setThinking] = useState(false);
  const idRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (mentions.length) endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [mentions.length, thinking]);

  const suggestions: Record<string, string> = {
    scorer: 'Who are my hottest leads right now?', speed: 'How fast are we replying to new leads?', show: 'How many calls are confirmed?',
    pipeline: 'What deals are going stale?', coach: 'Which closer needs coaching?', analyst: 'Did anything move more than 10% this week?', ads: 'Which campaign should I cut?',
  };
  function send(e?: React.FormEvent) {
    e?.preventDefault();
    const question = (q || suggestions[to]).trim();
    if (!question || thinking) return;
    setQ(''); setThinking(true);
    const a = askAgent(ds, to, question, crm.deals, crm.scores, crm.today);
    setTimeout(() => { setMentions(m => [...m.slice(-5), { id: idRef.current++, agent: to, q: question, a }]); setThinking(false); }, 600 + Math.random() * 400);
  }

  return (
    <>
      <p className="lead-sub">AI employees that do the tracking, scoring and follow up on their own. They show their work, and they ask before anything they cannot undo.</p>
      <div className="kpis">
        <Kpi hero label="Hours given back" value={num(team.hours)} note="last 30 days" />
        <Kpi label="Actions taken" value={num(team.actions)} note="last 30 days" />
        <Kpi label="Waiting on you" value={num(team.pending.length)} note={team.pending.length ? 'approvals below' : 'all caught up'} />
        <Kpi label="Hot leads right now" value={num(team.hot)} note="scored by Lead Scorer" />
      </div>

      <div className="brain">
        <Card title="# team" meta="Agents post their work here. @mention one to give it a job.">
          <div className="channel">
            {posts.map(p => (
              <div className="post" key={p.agent + p.time}>
                <span className="av ag">{agentInitials(team.byId[p.agent].name)}</span>
                <div className="post-b">
                  <div className="post-h"><Link href={`/agents/${p.agent}`} className="post-n">{team.byId[p.agent].name}</Link><span className="post-t">{p.time}</span></div>
                  <div className="post-title">{p.title}</div>
                  {p.lines.map((l, i) => <div className="post-l" key={i}>{l}</div>)}
                </div>
              </div>
            ))}
            {mentions.map(m => (
              <div key={m.id}>
                <div className="post you"><span className="av">You</span><div className="post-b"><div className="post-h"><span className="post-n">You</span></div><div className="post-l">@{team.byId[m.agent].name} {m.q}</div></div></div>
                <div className="post"><span className="av ag">{agentInitials(team.byId[m.agent].name)}</span><div className="post-b"><div className="post-h"><span className="post-n">{team.byId[m.agent].name}</span><span className="post-t">now</span></div><Typed text={m.a} /></div></div>
              </div>
            ))}
            {thinking && <div className="post"><span className="av ag">{agentInitials(team.byId[to].name)}</span><div className="post-b"><span className="thinking">{team.byId[to].name} is working on it</span></div></div>}
            <div ref={endRef} />
          </div>
          <div className="mention-to" role="group" aria-label="Who to ask">
            {team.agents.map(a => <button key={a.id} className={a.id === to ? 'on' : ''} aria-pressed={a.id === to} onClick={() => setTo(a.id)}>@{a.name}</button>)}
          </div>
          <form className="askrow chat-in" onSubmit={send}>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder={suggestions[to]} aria-label={`Message ${team.byId[to].name}`} autoComplete="off" />
            <button className="go" type="submit">Send</button>
          </form>
        </Card>

        <div className="stack">
          <Card title="Waiting on you" meta={team.pending.length ? `${team.pending.length} to review` : undefined}>
            {team.pending.length ? team.pending.map(p => <ApprovalCard key={p.id} p={p} team={team} />)
              : <p className="note" style={{ marginTop: 0 }}>Nothing waiting. Every agent is working on its own.</p>}
            {team.decided.length > 0 && <div className="decided">{team.decided.map(p => <div key={p.id}><span className={p.v === 'approved' ? 'good' : 'dim'}>{p.v === 'approved' ? 'Approved' : 'Declined'}</span> {p.title}</div>)}</div>}
          </Card>
          <Card title="Live activity">
            <LiveFeed crm={crm} team={team} />
          </Card>
        </div>
      </div>

      <h2 className="sec-h">The team</h2>
      <div className="roster">
        {team.agents.map(a => {
          const st = team.stats[a.id];
          const waiting = team.pending.filter(p => p.agent === a.id).length;
          const mode = crm.edits.autonomy[a.id] || 'approval';
          return (
            <Link key={a.id} href={`/agents/${a.id}`} className="agent">
              <div className="agent-h"><span className="av ag">{agentInitials(a.name)}</span><div><div className="agent-n">{a.name}</div><div className="agent-r">{a.role}</div></div></div>
              <div className="agent-v"><span>{st.value}</span> {st.label}</div>
              <div className="agent-f">
                <span className={waiting ? 'warn' : 'live'}>{waiting ? `${waiting} waiting on you` : 'Working'}</span>
                <span>{a.trigger}</span>
              </div>
              <div className="agent-m">{mode === 'auto' ? 'Acts on its own' : mode === 'suggest' ? 'Suggests only' : 'Asks before acting'}</div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
