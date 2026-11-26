'use client';
import { useCallback, useMemo, useState } from 'react';
import { AddDeal, DealPanel, useCrm } from '@/components/crm';
import { Card, Seg } from '@/components/ui';
import { daysBetween, dealSummary, type StageId } from '@/lib/crm';
import { initials, money, num, shortDate } from '@/lib/format';

type Sort = 'recent' | 'value' | 'name';

export default function Contacts() {
  const crm = useCrm();
  const { ds, deals, stages, today } = crm;
  const smb = ds.org.profile.id === 'smb';
  const [q, setQ] = useState('');
  const [stage, setStage] = useState<'all' | 'open' | StageId>('open');
  const [sort, setSort] = useState<Sort>('recent');
  const [limit, setLimit] = useState(50);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const close = useCallback(() => setOpen(null), []);
  const closeAdd = useCallback(() => setAdding(false), []);

  const lastAct = (id: string) => {
    const d = deals.find(x => x.id === id)!;
    return d.activities.reduce((m, a) => (a.date > m.date ? a : m), d.activities[0]);
  };
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const isOpen = (id: StageId) => stages.find(x => x.id === id)!.open;
    const list = deals.filter(d => (stage === 'all' || (stage === 'open' ? isOpen(d.stage) : d.stage === stage))
      && (!s || `${d.name} ${d.company} ${d.email} ${d.source} ${d.owner}`.toLowerCase().includes(s)));
    return list.sort((a, b) => sort === 'value' ? b.value - a.value : sort === 'name' ? a.name.localeCompare(b.name)
      : lastAct(b.id).date.localeCompare(lastAct(a.id).date));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deals, q, stage, sort, stages]);

  return (
    <>
      <div className="crm-bar">
        <input className="crm-search" value={q} onChange={e => { setQ(e.target.value); setLimit(50); }} placeholder={smb ? 'Search name, company, email or owner' : 'Search name, email or owner'} aria-label="Search contacts" />
        <select value={stage} onChange={e => { setStage(e.target.value as typeof stage); setLimit(50); }} aria-label="Filter by stage">
          <option value="open">Open deals</option>
          <option value="all">Everyone</option>
          {stages.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <div className="crm-bar-r">
          {crm.changed > 0 && <button className="sbtn ghost" onClick={crm.reset}>Reset demo edits</button>}
          <button className="sbtn pri" onClick={() => setAdding(true)}>Add contact</button>
        </div>
      </div>

      <Card title={`${num(rows.length)} ${rows.length === 1 ? 'contact' : 'contacts'}`} right={<Seg label="Sort by" value={sort} onChange={setSort} options={[{ id: 'recent', label: 'Recent' }, { id: 'value', label: 'Value' }, { id: 'name', label: 'Name' }]} />}>
        <div className="tw"><table className="sheet contacts">
          <thead><tr><th>Name</th>{smb && <th>Company</th>}<th>Score</th><th>Stage</th><th>Value</th><th>Owner</th><th>Source</th><th>Last activity</th><th>Next step</th></tr></thead>
          <tbody>
            {rows.slice(0, limit).map(d => {
              const a = lastAct(d.id), sum = dealSummary(ds, d), ago = daysBetween(a.date, today);
              return (
                <tr key={d.id} className="click" onClick={() => setOpen(d.id)} tabIndex={0} onKeyDown={e => e.key === 'Enter' && setOpen(d.id)}>
                  <td><span className="av">{initials(d.name)}</span>{d.name}</td>
                  {smb && <td className="txt">{d.company}</td>}
                  <td className="vl"><span className={`score sm s-${crm.scores[d.id].label.toLowerCase()}`} title={crm.scores[d.id].reasons.join(', ')}>{crm.scores[d.id].score}</span></td>
                  <td className={`txt st-${d.stage}`}>{stages.find(s => s.id === d.stage)?.label}</td>
                  <td className="vl">{money(d.value)}</td>
                  <td className="txt">{d.owner.split(' ')[0] || 'Unassigned'}</td>
                  <td className="txt">{d.source}</td>
                  <td className="txt">{ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : shortDate(a.date)}</td>
                  <td className={`txt wrap ${sum.urgent ? 'bad' : ''}`}>{sum.next}</td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={9} className="empty">No contacts match.</td></tr>}
          </tbody>
        </table></div>
        {rows.length > limit && <button className="sbtn ghost more" onClick={() => setLimit(l => l + 100)}>Show more ({num(rows.length - limit)})</button>}
      </Card>

      <DealPanel crm={crm} id={open} onClose={close} />
      <AddDeal crm={crm} open={adding} onClose={closeAdd} onAdded={id => { setAdding(false); setOpen(id); }} />
    </>
  );
}
