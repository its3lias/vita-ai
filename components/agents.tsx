'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import type { Crm } from './crm';
import { agentsFor, agentStats, feedFor, proposalsFor, type FeedItem, type Proposal } from '@/lib/agents';

export const agentInitials = (name: string) => name.split(/[\s-]+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

/** Everything about the AI Team, computed from the live CRM. */
export function useAgents(crm: Crm) {
  const { ds } = crm;
  const agents = useMemo(() => agentsFor(ds), [ds]);
  const all = useMemo(() => proposalsFor(ds, crm.deals, crm.scores, crm.today), [ds, crm.deals, crm.scores, crm.today]);
  const pending = all.filter(p => !crm.edits.approvals[p.id]);
  const decided = Object.entries(crm.edits.approvals).map(([id, v]) => ({ id, v, title: crm.edits.approvalTitles[id] || 'Agent proposal' }));
  const feed = useMemo(() => feedFor(ds, crm.deals, crm.scores, crm.today), [ds, crm.deals, crm.scores, crm.today]);
  const { stats, hot } = useMemo(() => agentStats(ds, crm.deals, crm.scores), [ds, crm.deals, crm.scores]);
  const byId = Object.fromEntries(agents.map(a => [a.id, a]));
  const actions = Object.values(stats).reduce((s, x) => s + x.actions, 0);
  const hours = Math.round(agents.reduce((s, a) => s + stats[a.id].actions * a.minutesEach, 0) / 60);

  /** Approving does the thing: moves deals, re-routes, sends messages, adds notes. */
  const approve = (p: Proposal) => {
    const smb = ds.org.profile.id === 'smb';
    const a = p.apply;
    if (a.kind === 'lose') a.ids.forEach(id => crm.move(id, 'lost', a.reason));
    if (a.kind === 'route') a.ids.forEach(id => { crm.setOwner(id, a.to); crm.note(id, 'note', `Re-routed to ${a.to} by Lead Scorer`); });
    if (a.kind === 'text') a.ids.forEach(id => { const d = crm.deals.find(x => x.id === id); if (d) crm.send(id, { dir: 'out', channel: smb ? 'email' : 'sms', text: a.text.replace('{first}', d.name.split(' ')[0]), by: 'Show-Rate agent', ...(smb ? { subject: 'New time?' } : {}) }); });
    if (a.kind === 'note') a.ids.forEach(id => crm.note(id, 'note', a.text));
    crm.decide(p.id, 'approved', p.title);
  };
  const decline = (p: Proposal) => crm.decide(p.id, 'declined', p.title);
  return { agents, byId, pending, decided, feed, stats, hot, actions, hours, approve, decline };
}
export type Team = ReturnType<typeof useAgents>;

export function ApprovalCard({ p, team }: { p: Proposal; team: Team }) {
  const a = team.byId[p.agent];
  return (
    <div className="appr">
      <div className="appr-h"><span className="av ag">{agentInitials(a.name)}</span><span className="appr-a">{a.name}</span><span className="appr-w">waiting on you</span></div>
      <h4>{p.title}</h4>
      <p>{p.detail}</p>
      <p className="appr-e">{p.effect}</p>
      <div className="appr-b"><button className="sbtn ghost" onClick={() => team.decline(p)}>Decline</button><button className="sbtn pri" onClick={() => team.approve(p)}>Approve</button></div>
    </div>
  );
}

/** Live activity: the seeded feed plus new work ticking in while you watch. */
export function LiveFeed({ crm, team, agent, limit = 12 }: { crm: Crm; team: Team; agent?: string; limit?: number }) {
  const { presenter } = useApp();
  const [live, setLive] = useState<FeedItem[]>([]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setLive([]);
    const open = crm.deals.filter(d => d.stage !== 'lost' && d.stage !== 'won');
    if (!open.length) return;
    const smb = crm.ds.org.profile.id === 'smb';
    const make = (): FeedItem => {
      const d = open[Math.floor(Math.random() * open.length)];
      const s = crm.scores[d.id];
      const opts: FeedItem[] = [
        { agent: 'scorer', text: `Re-scored ${d.name}: ${s.score} (${s.label})`, minsAgo: 0, dealId: d.id },
        { agent: 'speed', text: `${smb ? 'Answered' : 'Replied to'} ${d.name} in ${18 + Math.floor(Math.random() * 40)} seconds`, minsAgo: 0, dealId: d.id },
        { agent: 'show', text: `Sent ${d.name} a reminder for tomorrow's ${smb ? 'meeting' : 'call'}`, minsAgo: 0, dealId: d.id },
        { agent: 'pipeline', text: `Logged ${d.name}'s latest ${smb ? 'email' : 'message'} to the deal`, minsAgo: 0, dealId: d.id },
        { agent: 'analyst', text: `Checked ${crm.ds.channels[Math.floor(Math.random() * crm.ds.channels.length)].name}: nothing moved more than 10%`, minsAgo: 0 },
      ];
      const pool = agent ? opts.filter(o => o.agent === agent) : opts;
      return (pool.length ? pool : opts)[Math.floor(Math.random() * (pool.length || opts.length))];
    };
    const t = setInterval(() => {
      if (document.hidden) return;
      setLive(l => [make(), ...l].slice(0, 8));
      setTick(x => x + 1);
    }, presenter ? 2600 : 5200);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crm.ds, presenter, agent]);
  const items = [...live.map((x, i) => ({ ...x, key: `l${tick - i}` })), ...team.feed.filter(f => !agent || f.agent === agent).map((x, i) => ({ ...x, key: `s${i}` }))].slice(0, limit);
  const ago = (m: number) => (m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`);
  return (
    <ol className="afeed">
      {items.map(f => (
        <li key={f.key}>
          {!agent && <span className="afeed-a">{team.byId[f.agent]?.name}</span>}
          <span className="afeed-t">{f.text}</span>
          <span className="afeed-w">{ago(f.minsAgo)}</span>
        </li>
      ))}
    </ol>
  );
}

export function AgentLink({ id, team }: { id: string; team: Team }) {
  const a = team.byId[id];
  return <Link href={`/agents/${id}`} className="alink">{a.name}</Link>;
}
