'use client';
import { useCallback, useMemo, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconX } from '@/components/icons';
import { useCrm, DealPanel } from '@/components/crm';
import { Card, Seg } from '@/components/ui';
import type { Deal } from '@/lib/crm';

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const parse = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

interface Ev { deal: Deal; date: string; hour: number; min: number; closer: string; status: 'Showed' | 'No show' | 'Closed' | 'Confirmed' | 'Reminder sent' | 'Booked by you' }

export default function CalendarPage() {
  const crm = useCrm();
  const { ds, today } = crm;
  const smb = ds.org.profile.id === 'smb';
  const closers = ds.reps.filter(r => r.role === 'closer');
  const [who, setWho] = useState('all');
  const [week, setWeek] = useState(0);
  const [panel, setPanel] = useState<string | null>(null);
  const [slot, setSlot] = useState<{ date: string; hour: number } | null>(null);
  const [pick, setPick] = useState('');
  const closePanel = useCallback(() => setPanel(null), []);

  const days = useMemo(() => {
    const t = parse(today);
    const mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7) + week * 7);
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return iso(d); });
  }, [today, week]);

  const events = useMemo(() => {
    const out: Ev[] = [];
    for (const d of crm.deals) {
      const b = crm.edits.bookings[d.id];
      if (b) { const [h, m] = b.time.split(':').map(Number); out.push({ deal: d, date: b.date, hour: h, min: m, closer: b.closer, status: 'Booked by you' }); continue; }
      const r = hash(d.id);
      const closer = d.closer || closers[Math.floor(r * closers.length)].name;
      const call = d.activities.find(a => a.kind === 'call' || a.kind === 'noshow');
      if (call) {
        const status = d.stage === 'won' ? 'Closed' : call.kind === 'noshow' ? 'No show' : 'Showed';
        out.push({ deal: d, date: call.date, hour: HOURS[Math.floor(r * HOURS.length)], min: r > 0.5 ? 30 : 0, closer, status });
      }
      if (d.stage === 'booked') {
        // Upcoming calls land on the next few weekdays
        const dt = parse(today); let add = Math.floor(r * 4) + (call ? 1 : 0);
        while (add > 0 || dt.getDay() === 0 || dt.getDay() === 6) { dt.setDate(dt.getDate() + 1); if (dt.getDay() !== 0 && dt.getDay() !== 6) add--; }
        out.push({ deal: d, date: iso(dt), hour: HOURS[Math.floor(hash(d.id + 'b') * HOURS.length)], min: hash(d.id + 'm') > 0.5 ? 30 : 0, closer, status: hash(d.id + 'c') < 0.8 ? 'Confirmed' : 'Reminder sent' });
      }
    }
    return out.filter(e => days.includes(e.date) && (who === 'all' || e.closer === who));
  }, [crm.deals, crm.edits.bookings, closers, today, days, who]);

  const cell = (date: string, h: number) => events.filter(e => e.date === date && e.hour === h).sort((a, b) => a.min - b.min);
  const upcoming = events.filter(e => e.date >= today && e.status !== 'Showed' && e.status !== 'No show' && e.status !== 'Closed');
  const open = crm.deals.filter(d => d.stage === 'lead' || d.stage === 'held' || d.stage === 'proposal').sort((a, b) => crm.scores[b.id].score - crm.scores[a.id].score).slice(0, 40);
  const bookIt = () => {
    if (!slot || !pick) return;
    crm.book(pick, { date: slot.date, time: `${String(slot.hour).padStart(2, '0')}:00`, closer: who === 'all' ? closers[0].name : who });
    crm.note(pick, 'set', `${smb ? 'Meeting' : 'Call'} booked from the calendar`);
    setSlot(null); setPick('');
  };
  const label = (date: string) => parse(date).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
  const range = `${parse(days[0]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to ${parse(days[6]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

  return (
    <>
      <div className="crm-bar">
        <div className="seg" role="group" aria-label="Week">
          <button onClick={() => setWeek(w => w - 1)} aria-label="Previous week"><IconChevronLeft /></button>
          <button className={week === 0 ? 'on' : ''} onClick={() => setWeek(0)}>This week</button>
          <button onClick={() => setWeek(w => w + 1)} aria-label="Next week"><IconChevronRight /></button>
        </div>
        <span className="cal-range">{range}</span>
        <div className="crm-bar-r">
          <Seg label="Whose calendar" value={who} onChange={setWho} options={[{ id: 'all', label: 'Everyone' }, ...closers.map(c => ({ id: c.name, label: c.name.split(' ')[0] }))]} />
        </div>
      </div>

      <div className="cal-wrap">
        <div className="cal" role="grid" aria-label={`Calendar, ${range}`}>
          <div className="cal-hd" />
          {days.map(d => <div key={d} className={`cal-hd ${d === today ? 'today' : ''}`}>{label(d)}</div>)}
          {HOURS.map(h => (
            <div className="cal-row" key={h} style={{ display: 'contents' }}>
              <div className="cal-h">{h > 12 ? h - 12 : h}{h >= 12 ? 'pm' : 'am'}</div>
              {days.map(d => {
                const evs = cell(d, h);
                const past = d < today;
                return (
                  <div key={d + h} className={`cal-c ${past ? 'past' : ''} ${parse(d).getDay() % 6 === 0 ? 'wkend' : ''}`} onClick={() => !past && !evs.length && setSlot({ date: d, hour: h })}>
                    {evs.map(e => (
                      <button key={e.deal.id + e.date} className={`ev ev-${e.status.replace(/\s/g, '').toLowerCase()}`} onClick={ev => { ev.stopPropagation(); setPanel(e.deal.id); }}>
                        <b>{e.deal.name}</b>
                        <span>{h > 12 ? h - 12 : h}:{String(e.min).padStart(2, '0')} · {e.closer.split(' ')[0]}</span>
                        <span className="ev-s">{e.status}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="note">Click an open slot to book someone. Confirmations and reminders are sent by the Show-Rate agent 24 hours and 1 hour before.</p>

      <div className="g2e" style={{ marginTop: 14 }}>
        <Card title="Coming up" meta={`${upcoming.length} this week`}>
          <ol className="srclist">
            {upcoming.slice(0, 8).map(e => <li key={e.deal.id}><span className="sn">{e.deal.name}</span><span className="sw">{label(e.date)}, {e.hour > 12 ? e.hour - 12 : e.hour}:{String(e.min).padStart(2, '0')} · {e.closer.split(' ')[0]} · {e.status}</span></li>)}
            {!upcoming.length && <li><span className="sw">Nothing booked yet this week.</span></li>}
          </ol>
        </Card>
        <Card title="Booking links" meta="Prospects book themselves">
          <ul className="srclist">
            {closers.map(c => <li key={c.id}><span className="sn">{c.name}</span><span className="sw mono">book.{ds.org.name.toLowerCase().split(' ')[0]}.com/{c.name.split(' ')[0].toLowerCase()}</span></li>)}
          </ul>
          <p className="note">{smb ? '30 minute meetings' : '45 minute calls'}, round robin by default, weekdays 8am to 6pm. Each booking lands in the CRM and the inbox.</p>
        </Card>
      </div>

      {slot && (
        <div className="modal-bg" onMouseDown={e => e.target === e.currentTarget && setSlot(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="bk-title">
            <div className="modal-h"><h2 id="bk-title">Book {label(slot.date)} at {slot.hour > 12 ? slot.hour - 12 : slot.hour}{slot.hour >= 12 ? 'pm' : 'am'}</h2><button className="x" onClick={() => setSlot(null)} aria-label="Close"><IconX size={18} /></button></div>
            <p className="modal-sub">With {who === 'all' ? closers[0].name : who}. Hottest open contacts first.</p>
            <div className="field"><label htmlFor="bk-who">Contact</label>
              <select id="bk-who" value={pick} onChange={e => setPick(e.target.value)}>
                <option value="">Choose a contact</option>
                {open.map(d => <option key={d.id} value={d.id}>{d.name}{smb && d.company ? `, ${d.company}` : ''} · score {crm.scores[d.id].score}</option>)}
              </select>
            </div>
            <div className="modal-f"><button className="sbtn ghost" onClick={() => setSlot(null)}>Cancel</button><button className="sbtn pri" disabled={!pick} onClick={bookIt}>Book it</button></div>
          </div>
        </div>
      )}
      <DealPanel crm={crm} id={panel} onClose={closePanel} />
    </>
  );
}
