'use client';
import { useEffect, useMemo, useState } from 'react';
import { ADMIN_ROLE } from '@/lib/access';
import { useApp } from '@/components/AppProvider';
import { Card, Kpi, Seg } from '@/components/ui';
import { brainFor, canSee, sourceItems } from '@/lib/brain';
import { num } from '@/lib/format';

const ago = (min: number) => (min < 1 ? 'just now' : min < 60 ? `${Math.round(min)}m ago` : min < 1440 ? `${Math.round(min / 60)}h ago` : `${Math.round(min / 1440)}d ago`);

export default function Knowledge() {
  const { ds, presenter, role: me } = useApp();
  const admin = me === ADMIN_ROLE;
  const L = ds.org.profile;
  const lib = brainFor(ds);
  const [pick, setRole] = useState<string>('all');
  const role = admin ? pick : me;
  const base = useMemo(() => lib.sources.filter(s => s.items).map(s => ({ ...s, n: sourceItems(ds, s) })), [lib, ds]);
  const [live, setLive] = useState<Record<string, number>>({});
  const [mins, setMins] = useState(0);

  // A couple of sources index live: counts tick up and their "updated" stays fresh
  useEffect(() => {
    setLive({});
    const step = presenter ? 1200 : 2400;
    const t = setInterval(() => {
      if (document.hidden) return;
      setLive(l => {
        const next = { ...l };
        base.filter(s => s.indexing).forEach(s => (next[s.id] = (next[s.id] || 0) + 1 + Math.floor(Math.random() * 3)));
        return next;
      });
      setMins(m => m + step / 60000);
    }, step);
    return () => clearInterval(t);
  }, [base, presenter]);

  const rows = base.filter(s => role === 'all' || canSee(s.roles, role));
  const total = base.reduce((s, x) => s + x.n + (live[x.id] || 0), 0);
  const calls = base.filter(s => s.type === 'Call recordings').reduce((s, x) => s + x.n + (live[x.id] || 0), 0);

  return (
    <>
      <p className="lead-sub">Everything the Company Brain and {L.clone.first}&apos;s clone are trained on. Private to {ds.org.name}, permissioned by role and never used to train public models.</p>
      <div className="kpis">
        <Kpi hero label="Items indexed" value={num(total)} note="docs, calls, messages and lessons" />
        <Kpi label="Call recordings" value={num(calls)} note="transcribed and searchable" />
        <Kpi label="Sources" value={num(base.length)} note={`across ${new Set(base.map(s => s.where)).size} tools`} />
        <Kpi label="Role assistants" value={num(L.roles.length)} note={L.roles.join(', ')} />
      </div>
      <Card title="Trained on" right={admin ? <Seg label="Filter by role" value={role} onChange={setRole} options={[{ id: 'all', label: 'All' }, ...L.roles.map(r => ({ id: r, label: r }))]} /> : <span className="m">Showing what {role} can see, {base.length - rows.length} hidden</span>}>
        <div className="tw"><table className="sheet know">
          <thead><tr><th>Source</th><th>Type</th><th>Where it lives</th><th>Items</th><th>Who can see it</th><th>Updated</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map(s => (
              <tr key={s.id}>
                <td>{s.name}</td><td>{s.type}</td><td>{s.where}</td>
                <td>{num(s.n + (live[s.id] || 0))} <span className="unit">{s.unit}</span></td>
                <td className="roles">{s.roles === 'all' ? 'Everyone' : s.roles.length === 1 ? `${s.roles[0]} only` : s.roles.join(', ')}</td>
                <td>{ago(s.indexing ? 0 : s.updatedMin + mins)}</td>
                <td>{s.indexing ? <span className="st sync"><span className="spin" />Indexing</span> : <span className="st on">Live</span>}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
        <p className="note">New calls and documents are picked up automatically. Anything marked for one role is invisible to every other assistant.</p>
      </Card>
    </>
  );
}
