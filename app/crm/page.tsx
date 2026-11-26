'use client';
import { useCallback, useMemo, useState } from 'react';
import { Kpi } from '@/components/ui';
import { AddDeal, DealPanel, useCrm } from '@/components/crm';
import { daysBetween, dealSummary, type StageId } from '@/lib/crm';
import { fp, initials, money, num } from '@/lib/format';

export default function Pipeline() {
  const crm = useCrm();
  const { ds, deals, stages, today } = crm;
  const smb = ds.org.profile.id === 'smb';
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [owner, setOwner] = useState('all');
  const [over, setOver] = useState<StageId | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const setters = ds.reps.filter(r => r.role === 'setter');
  const close = useCallback(() => setOpen(null), []);
  const closeAdd = useCallback(() => setAdding(false), []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return deals.filter(d => (owner === 'all' || d.owner === owner || d.closer === owner) && (!s || `${d.name} ${d.company} ${d.source}`.toLowerCase().includes(s)));
  }, [deals, q, owner]);

  // Closed columns only show the last 30 days, like most CRMs
  const inCol = (id: StageId) => filtered.filter(d => d.stage === id && (stages.find(s => s.id === id)!.open || daysBetween(d.stageSince, today) < 30))
    .sort((a, b) => (a.stageSince < b.stageSince ? 1 : -1));
  const openDeals = deals.filter(d => stages.find(s => s.id === d.stage)?.open && d.stage !== 'lead');
  const won30 = deals.filter(d => d.stage === 'won' && daysBetween(d.stageSince, today) < 30);
  // Win rate counts calls that happened; no-shows are a show rate problem, not a closing one
  const lost30 = deals.filter(d => d.stage === 'lost' && daysBetween(d.stageSince, today) < 30 && d.activities.some(a => a.kind === 'call'));
  const overdue = deals.filter(d => dealSummary(ds, d).urgent).length;

  return (
    <>
      <div className="kpis">
        <Kpi hero label="Open pipeline" value={money(openDeals.reduce((s, d) => s + d.value, 0), true)} note={`${num(openDeals.length)} deals in play`} />
        <Kpi label="Won, last 30 days" value={money(won30.reduce((s, d) => s + d.value, 0), true)} note={`${num(won30.length)} deals`} />
        <Kpi label="Win rate" value={fp((won30.length / Math.max(1, won30.length + lost30.length)) * 100)} note="of calls held, last 30 days" />
        <Kpi label="Need attention" value={num(overdue)} note="overdue follow ups and new leads" />
      </div>

      <div className="crm-bar">
        <input className="crm-search" value={q} onChange={e => setQ(e.target.value)} placeholder={smb ? 'Search people, companies, sources' : 'Search people and sources'} aria-label="Search deals" />
        <select value={owner} onChange={e => setOwner(e.target.value)} aria-label="Filter by owner">
          <option value="all">Everyone</option>
          {ds.reps.map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
        </select>
        <div className="crm-bar-r">
          {crm.changed > 0 && <button className="sbtn ghost" onClick={crm.reset}>Reset demo edits</button>}
          <button className="sbtn pri" onClick={() => setAdding(true)}>Add contact</button>
        </div>
      </div>

      <div className="board" role="list">
        {stages.map(s => {
          const col = inCol(s.id);
          return (
            <section key={s.id} className={`col ${over === s.id ? 'over' : ''}`} role="listitem" aria-label={s.label}
              onDragOver={e => { e.preventDefault(); setOver(s.id); }} onDragLeave={() => setOver(o => (o === s.id ? null : o))}
              onDrop={e => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/plain'); const d = deals.find(x => x.id === id); if (d && d.stage !== s.id) crm.move(id, s.id, s.id === 'lost' ? 'Marked lost from the board' : undefined); }}>
              <header>
                <span className="cl">{s.label}</span><span className="cc">{col.length}</span>
                <span className="cv">{money(col.reduce((x, d) => x + d.value, 0), true)}</span>
              </header>
              {!s.open && <div className="col-note">Last 30 days</div>}
              <div className="cards">
                {col.slice(0, expanded[s.id] ? 200 : 12).map(d => {
                  const sum = dealSummary(ds, d);
                  const age = daysBetween(d.stageSince, today);
                  return (
                    <button key={d.id} className={`dcard ${d.custom ? 'new' : ''}`} draggable onDragStart={e => e.dataTransfer.setData('text/plain', d.id)} onClick={() => setOpen(d.id)}>
                      <span className="dn">{d.name}</span>
                      <span className="ds">{smb ? d.company : d.source}</span>
                      <span className="dm">
                        <span className={`score sm s-${crm.scores[d.id].label.toLowerCase()}`} title={crm.scores[d.id].reasons.join(', ')}>{crm.scores[d.id].score}</span>
                        <span className="dv">{money(d.value)}</span>
                        <span className={`da ${sum.urgent ? 'bad' : ''}`}>{age === 0 ? 'today' : `${age}d`}</span>
                        <span className="av sm" title={d.owner}>{initials(d.owner || '?')}</span>
                      </span>
                    </button>
                  );
                })}
                {col.length > 12 && <button className="col-more" onClick={() => setExpanded(x => ({ ...x, [s.id]: !x[s.id] }))}>{expanded[s.id] ? 'Show fewer' : `Show all ${col.length}`}</button>}
                {!col.length && <div className="col-empty">Drop a deal here</div>}
              </div>
            </section>
          );
        })}
      </div>
      <p className="note">Drag a deal to move it, or open it to change the stage. Changes are saved in this browser. Owners: {setters.map(r => r.name.split(' ')[0]).join(', ')} set, {ds.reps.filter(r => r.role === 'closer').map(r => r.name.split(' ')[0]).join(', ')} close.</p>

      <DealPanel crm={crm} id={open} onClose={close} />
      <AddDeal crm={crm} open={adding} onClose={closeAdd} onAdded={id => { setAdding(false); setOpen(id); }} />
    </>
  );
}
