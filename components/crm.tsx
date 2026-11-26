'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IconX } from './icons';
import { useApp } from './AppProvider';
import { applyEdits, clearEdits, daysBetween, dealSummary, emptyEdits, loadEdits, saveEdits, seedDeals, stagesFor, type Activity, type Autonomy, type Booking, type CrmEdits, type Deal, type Msg, type StageId } from '@/lib/crm';
import { scoreAll } from '@/lib/score';
import { initials, money, shortDate } from '@/lib/format';

/** The CRM's data: seeded deals plus whatever the presenter changed in this browser. */
export function useCrm() {
  const { ds } = useApp();
  const seed = useMemo(() => seedDeals(ds), [ds]);
  const [edits, setEdits] = useState<CrmEdits>(emptyEdits);
  useEffect(() => setEdits(loadEdits(ds)), [ds]);
  const update = useCallback((f: (e: CrmEdits) => CrmEdits) => setEdits(e => { const n = f(e); saveEdits(ds, n); return n; }), [ds]);
  const deals = useMemo(() => applyEdits(ds, seed, edits), [ds, seed, edits]);
  const today = ds.days[ds.days.length - 1].date;

  const move = (id: string, stage: StageId, reason?: string) => update(e => ({ ...e, stages: { ...e.stages, [id]: { stage, date: today, reason } } }));
  const note = (id: string, kind: Activity['kind'], text: string) => update(e => ({ ...e, notes: { ...e.notes, [id]: [...(e.notes[id] || []), { id: 'n' + Date.now(), date: today, kind, text, who: 'You' }] } }));
  const add = (d: Omit<Deal, 'id' | 'activities' | 'created' | 'stageSince' | 'stage' | 'closer' | 'product' | 'channel'> & { stage?: StageId }) => {
    const id = 'custom-' + Date.now();
    const deal: Deal = { ...d, id, closer: '', product: '', channel: '', stage: d.stage || 'lead', created: today, stageSince: today, custom: true,
      activities: [{ id: 'a0', date: today, kind: 'created', text: `Added by you. Source: ${d.source}`, who: 'You' }] };
    update(e => ({ ...e, added: [deal, ...e.added] }));
    return id;
  };
  const reset = () => { clearEdits(ds); setEdits(emptyEdits()); };
  const changed = Object.keys(edits.stages).length + Object.keys(edits.notes).length + edits.added.length + Object.keys(edits.owners).length
    + Object.keys(edits.messages).length + Object.keys(edits.approvals).length + Object.keys(edits.bookings).length;
  const scores = useMemo(() => scoreAll(ds, deals), [ds, deals]);
  const now = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const send = (dealId: string, m: Omit<Msg, 'id' | 'date' | 'time'>) =>
    update(e => ({ ...e, messages: { ...e.messages, [dealId]: [...(e.messages[dealId] || []), { ...m, id: 'm' + Date.now() + Math.random().toString(36).slice(2, 6), date: today, time: now() }] } }));
  const setOwner = (id: string, owner: string) => update(e => ({ ...e, owners: { ...e.owners, [id]: owner } }));
  const decide = (id: string, v: 'approved' | 'declined', title = '') => update(e => ({ ...e, approvals: { ...e.approvals, [id]: v }, approvalTitles: { ...e.approvalTitles, [id]: title } }));
  const setAutonomy = (agent: string, a: Autonomy) => update(e => ({ ...e, autonomy: { ...e.autonomy, [agent]: a } }));
  const book = (id: string, b: Booking) => update(e => ({ ...e, bookings: { ...e.bookings, [id]: b }, stages: { ...e.stages, [id]: { stage: 'booked', date: today } } }));
  return { ds, deals, stages: stagesFor(ds), today, move, note, add, reset, changed, edits, scores, send, setOwner, decide, setAutonomy, book, update };
}
export type Crm = ReturnType<typeof useCrm>;

const KIND_LABEL: Record<Activity['kind'], string> = { created: 'Lead', set: 'Booked', call: 'Call', noshow: 'No show', email: 'Email', proposal: 'Proposal', payment: 'Payment', note: 'Note', stage: 'Stage', lost: 'Lost' };

/** Side panel with everything about one deal. */
export function DealPanel({ crm, id, onClose }: { crm: Crm; id: string | null; onClose: () => void }) {
  const d = crm.deals.find(x => x.id === id);
  const [text, setText] = useState('');
  const [lostOpen, setLostOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!id) return;
    setText(''); setLostOpen(false);
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    panel.current?.focus();
    return () => window.removeEventListener('keydown', k);
  }, [id, onClose]);
  if (!id || !d) return null;
  const smb = crm.ds.org.profile.id === 'smb';
  const sum = dealSummary(crm.ds, d);
  // Newest first; on the same day, the most recently added first
  const acts = d.activities.map((a, i) => ({ a, i })).sort((x, y) => (x.a.date < y.a.date ? 1 : x.a.date > y.a.date ? -1 : y.i - x.i)).map(x => x.a);
  const reasons = smb ? ['Budget next fiscal year', 'Incumbent vendor', 'No decision maker', 'Not a fit'] : ['Price', 'Timing', 'Needs to talk to spouse', 'Not a fit'];
  const log = (kind: Activity['kind']) => { if (!text.trim()) return; crm.note(d.id, kind, text.trim()); setText(''); };

  return (
    <div className="drawer-bg" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={d.name}>
        <div className="dr-h">
          <span className="av">{initials(d.name)}</span>
          <div className="dr-t">
            <h2>{d.name}</h2>
            <div className="dr-s">{smb ? [d.title, d.company].filter(Boolean).join(', ') : d.source}</div>
          </div>
          <button className="x" onClick={onClose} aria-label="Close"><IconX size={18} /></button>
        </div>

        <div className="dr-val"><span>{money(d.value)}</span>{d.product && <span className="dr-prod">{d.product}</span>}
          {crm.scores[d.id] && <span className={`score s-${crm.scores[d.id].label.toLowerCase()}`}>{crm.scores[d.id].score} {crm.scores[d.id].label}</span>}</div>
        {crm.scores[d.id]?.reasons.length > 0 && d.stage !== 'won' && <div className="dr-why">Lead Scorer: {crm.scores[d.id].reasons.join(' · ')}</div>}

        <div className="field"><label htmlFor="dr-stage">Stage</label>
          <select id="dr-stage" value={d.stage} onChange={e => { const s = e.target.value as StageId; if (s === 'lost') setLostOpen(true); else crm.move(d.id, s); }}>
            {crm.stages.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        {lostOpen && (
          <div className="lost-pick">
            <span>Why was it lost?</span>
            <div>{reasons.map(r => <button key={r} className="sbtn" onClick={() => { crm.move(d.id, 'lost', r); setLostOpen(false); }}>{r}</button>)}</div>
          </div>
        )}

        <div className={`dr-sum ${sum.urgent ? 'urgent' : ''}`}>
          <div className="dr-sum-h">Vita summary</div>
          <p>{sum.text}</p>
          <p className="next"><b>Next step:</b> {sum.next}</p>
        </div>

        <dl className="dr-facts">
          <dt>{crm.ds.org.profile.labels.setter}</dt><dd>{d.owner || 'Unassigned'}</dd>
          <dt>{crm.ds.org.profile.labels.closer}</dt><dd>{d.closer || 'Not booked yet'}</dd>
          <dt>Source</dt><dd>{d.source}</dd>
          <dt>Email</dt><dd className="mono">{d.email}</dd>
          <dt>Phone</dt><dd className="mono">{d.phone}</dd>
          <dt>Created</dt><dd>{shortDate(d.created)} · {daysBetween(d.created, crm.today)}d ago</dd>
        </dl>

        <div className="dr-add">
          <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Add a note or log what happened" rows={2} />
          <div><button className="sbtn" onClick={() => log('call')} disabled={!text.trim()}>Log call</button><button className="sbtn pri" onClick={() => log('note')} disabled={!text.trim()}>Add note</button></div>
        </div>

        <div className="dr-tl-h">Timeline</div>
        <ol className="dr-tl">
          {acts.map((a, i) => (
            <li key={a.id + i}>
              <span className={`k k-${a.kind}`}>{KIND_LABEL[a.kind]}</span>
              <div><p>{a.text}</p><span className="when">{shortDate(a.date)} · {a.who}</span></div>
            </li>
          ))}
        </ol>
        <p className="note">Contact details are masked in this demo.</p>
      </aside>
    </div>
  );
}

/** Form to add a new contact with a deal. */
export function AddDeal({ crm, open, onClose, onAdded }: { crm: Crm; open: boolean; onClose: () => void; onAdded: (id: string) => void }) {
  const P = crm.ds.org.profile;
  const smb = P.id === 'smb';
  const setters = crm.ds.reps.filter(r => r.role === 'setter');
  const [f, setF] = useState({ name: '', company: '', title: '', email: '', phone: '', value: String(P.offers[1].value), source: crm.ds.channels[0].name, owner: setters[0]?.name || '' });
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    setTimeout(() => first.current?.focus(), 30);
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    const id = crm.add({ name: f.name.trim(), company: f.company.trim(), title: f.title.trim(), email: f.email.trim() || 'Not added', phone: f.phone.trim() || 'Not added', source: f.source, owner: f.owner, value: Number(f.value.replace(/[^0-9]/g, '')) || P.offers[1].value });
    setF({ ...f, name: '', company: '', title: '', email: '', phone: '' });
    onAdded(id);
  };
  return (
    <div className="modal-bg" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="ad-title" onSubmit={submit}>
        <div className="modal-h"><h2 id="ad-title">Add a contact</h2><button type="button" className="x" onClick={onClose} aria-label="Close"><IconX size={18} /></button></div>
        <p className="modal-sub">Creates the contact and a deal in New lead.</p>
        <div className="frow">
          <div className="field"><label htmlFor="ad-name">Name</label><input id="ad-name" ref={first} value={f.name} onChange={set('name')} required /></div>
          {smb ? <div className="field"><label htmlFor="ad-co">Company</label><input id="ad-co" value={f.company} onChange={set('company')} /></div>
            : <div className="field"><label htmlFor="ad-val">Deal value</label><input id="ad-val" inputMode="numeric" value={f.value} onChange={set('value')} /></div>}
        </div>
        <div className="frow">
          <div className="field"><label htmlFor="ad-email">Email</label><input id="ad-email" type="email" value={f.email} onChange={set('email')} /></div>
          <div className="field"><label htmlFor="ad-phone">Phone</label><input id="ad-phone" value={f.phone} onChange={set('phone')} /></div>
        </div>
        {smb && <div className="frow">
          <div className="field"><label htmlFor="ad-title2">Title</label><input id="ad-title2" value={f.title} onChange={set('title')} /></div>
          <div className="field"><label htmlFor="ad-val">Deal value</label><input id="ad-val" inputMode="numeric" value={f.value} onChange={set('value')} /></div>
        </div>}
        <div className="frow">
          <div className="field"><label htmlFor="ad-src">Source</label><select id="ad-src" value={f.source} onChange={set('source')}>{crm.ds.channels.map(c => <option key={c.id}>{c.name}</option>)}<option>Referral</option><option>Event</option></select></div>
          <div className="field"><label htmlFor="ad-owner">Owner</label><select id="ad-owner" value={f.owner} onChange={set('owner')}>{setters.map(r => <option key={r.id}>{r.name}</option>)}</select></div>
        </div>
        <div className="modal-f"><button type="button" className="sbtn ghost" onClick={onClose}>Cancel</button><button type="submit" className="sbtn pri" disabled={!f.name.trim()}>Add contact</button></div>
      </form>
    </div>
  );
}
