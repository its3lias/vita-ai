'use client';
/* Book a demo: pick a day, pick a time (shown in your own time zone), add your details.
   The booking is sent to /api/book; the confirmation only shows after it is accepted. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { BOOKING, slotsFor } from './booking-config';

const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SIZES = ['1 to 49 people', '50 to 149 people', '150 to 299 people', '300 to 500 people', '500+ people'];
type Field = 'name' | 'email' | 'company' | 'size' | 'goal';
type Errors = Partial<Record<Field, string>>;

/** The team's calendar date today, so the grid follows its days */
function teamToday() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: BOOKING.timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { y: +p.year, m: +p.month - 1, d: +p.day };
}
const key = (y: number, m: number, d: number) => `${y}-${m}-${d}`;

function ics(start: Date, name: string) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const end = new Date(start.getTime() + BOOKING.minutes * 60000);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vita AI//Demo//EN', 'BEGIN:VEVENT', `UID:${f(start)}-${Math.random().toString(36).slice(2)}@vita-ai`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`, `SUMMARY:Vita AI demo${name ? ` with ${name}` : ''}`, 'DESCRIPTION:A walkthrough of the Company Brain\\, AI clones\\, the AI team and the CRM. The call link arrives by email.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

export function BookingCalendar() {
  const today = useMemo(teamToday, []);
  const [month, setMonth] = useState({ y: today.y, m: today.m });
  const [day, setDay] = useState<{ y: number; m: number; d: number } | null>(null);
  const [slot, setSlot] = useState<Date | null>(null);
  const [step, setStep] = useState<'pick' | 'form' | 'done'>('pick');
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState('');
  const [tz, setTz] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { /* keep blank */ } }, []);
  useEffect(() => { if (step !== 'pick') headRef.current?.focus(); }, [step]);

  // Which days in the bookable window have at least one slot
  const open = useMemo(() => {
    const s = new Set<string>();
    for (let i = 0; i <= BOOKING.daysAhead; i++) {
      const dt = new Date(Date.UTC(today.y, today.m, today.d + i));
      const [y, m, d] = [dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()];
      if (slotsFor(y, m, d).length) s.add(key(y, m, d));
    }
    return s;
  }, [today]);
  useEffect(() => { // start on the first open day
    if (day) return;
    for (let i = 0; i <= BOOKING.daysAhead; i++) {
      const dt = new Date(Date.UTC(today.y, today.m, today.d + i));
      const k = key(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
      if (open.has(k)) { setDay({ y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate() }); setMonth({ y: dt.getUTCFullYear(), m: dt.getUTCMonth() }); break; }
    }
  }, [open, today, day]);

  const slots = day ? slotsFor(day.y, day.m, day.d) : [];
  const first = new Date(Date.UTC(month.y, month.m, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const daysIn = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
  const last = new Date(Date.UTC(today.y, today.m, today.d + BOOKING.daysAhead));
  const canPrev = month.y > today.y || month.m > today.m;
  const canNext = Date.UTC(month.y, month.m + 1, 1) <= last.getTime();
  const monthName = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const time = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const longDate = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const shift = (n: number) => setMonth(mo => { const d = new Date(Date.UTC(mo.y, mo.m + n, 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; });

  function validate(fd: FormData): Errors {
    const e: Errors = {};
    if (!String(fd.get('name') || '').trim()) e.name = 'Write your name';
    const em = String(fd.get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) e.email = 'Write a work email, like you@company.com';
    if (!String(fd.get('company') || '').trim()) e.company = 'Write your company name';
    if (!fd.get('size')) e.size = 'Choose your team size';
    return e;
  }

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!slot) return;
    const fd = new FormData(ev.currentTarget);
    const e = validate(fd);
    setErrors(e);
    if (Object.keys(e).length) { formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(e)[0]}"]`)?.focus(); return; }
    setSending(true); setFailed('');
    try {
      const res = await fetch('/api/book', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(fd), start: slot.toISOString(), minutes: BOOKING.minutes, timeZone: tz }) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || 'The booking did not go through.');
      setStep('done');
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'The booking did not go through.');
    } finally { setSending(false); }
  }

  const download = () => {
    if (!slot) return;
    const name = (formRef.current?.elements.namedItem('name') as HTMLInputElement | null)?.value || '';
    const url = URL.createObjectURL(new Blob([ics(slot, name)], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = 'vita-ai-demo.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className={`bk bk-${step}`}>
      <aside className="bk-info">
        <span className="logo">V</span>
        <h2 ref={headRef} tabIndex={-1}>{step === 'done' ? 'You’re booked' : 'Vita AI demo'}</h2>
        <ul className="bk-facts">
          <li><b>{BOOKING.minutes} minutes</b><span>Video call, link sent by email</span></li>
          <li><b>What you&apos;ll see</b><span>The Company Brain, AI clones, the AI team and the CRM, on a business like yours</span></li>
          {slot && <li className="bk-chosen"><b>{longDate(slot)}</b><span>{time(slot)} to {time(new Date(slot.getTime() + BOOKING.minutes * 60000))}{tz ? `, ${tz.replace(/_/g, ' ')}` : ''}</span></li>}
        </ul>
        {step === 'form' && <button className="bk-back" onClick={() => setStep('pick')}>Change the time</button>}
      </aside>

      {step === 'pick' && (
        <div className="bk-pick">
          <div className="bk-cal">
            <div className="bk-mh">
              <button onClick={() => shift(-1)} disabled={!canPrev} aria-label="Previous month"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg></button>
              <b aria-live="polite">{monthName}</b>
              <button onClick={() => shift(1)} disabled={!canNext} aria-label="Next month"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg></button>
            </div>
            <div className="bk-grid" role="grid" aria-label={`Days in ${monthName}`}>
              {WD.map(w => <span key={w} className="bk-wd" role="columnheader">{w}</span>)}
              {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
              {Array.from({ length: daysIn }, (_, i) => {
                const d = i + 1, k = key(month.y, month.m, d), ok = open.has(k);
                const on = day && key(day.y, day.m, day.d) === k;
                const isToday = k === key(today.y, today.m, today.d);
                return (
                  <button key={k} role="gridcell" disabled={!ok} aria-selected={!!on} className={`${on ? 'on' : ''} ${isToday ? 'today' : ''}`}
                    aria-label={new Date(Date.UTC(month.y, month.m, d)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }) + (ok ? '' : ', no times')}
                    onClick={() => { setDay({ y: month.y, m: month.m, d }); setSlot(null); }}>{d}</button>
                );
              })}
            </div>
            <p className="bk-tz">Times in {tz ? tz.replace(/_/g, ' ') : 'your time zone'}</p>
          </div>
          <div className="bk-slots">
            <b className="bk-sh">{day ? new Date(Date.UTC(day.y, day.m, day.d)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }) : 'Pick a day'}</b>
            <div className="bk-list" role="listbox" aria-label="Times">
              {slots.map(s => {
                const on = slot?.getTime() === s.getTime();
                return (
                  <div key={s.toISOString()} className={`bk-slot ${on ? 'on' : ''}`}>
                    <button role="option" aria-selected={on} onClick={() => setSlot(s)}>{time(s)}</button>
                    {on && <button className="bk-next" onClick={() => setStep('form')}>Next</button>}
                  </div>
                );
              })}
              {day && !slots.length && <p className="bk-none">No times left on this day. Pick another.</p>}
            </div>
          </div>
          {slot && <div className="bk-mbar"><span>{longDate(slot)}, {time(slot)}</span><button className="sbtn pri" onClick={() => setStep('form')}>Next</button></div>}
        </div>
      )}

      {step === 'form' && (
        <form ref={formRef} className="bk-form" onSubmit={submit} noValidate>
          <div className="field"><label htmlFor="bk-name">Name</label><input id="bk-name" name="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'e-name' : undefined} />{errors.name && <small id="e-name" className="bk-err">{errors.name}</small>}</div>
          <div className="field"><label htmlFor="bk-email">Work email</label><input id="bk-email" name="email" type="email" autoComplete="email" inputMode="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'e-email' : undefined} />{errors.email && <small id="e-email" className="bk-err">{errors.email}</small>}</div>
          <div className="field"><label htmlFor="bk-company">Company</label><input id="bk-company" name="company" autoComplete="organization" aria-invalid={!!errors.company} aria-describedby={errors.company ? 'e-company' : undefined} />{errors.company && <small id="e-company" className="bk-err">{errors.company}</small>}</div>
          <div className="field"><label htmlFor="bk-size">Team size</label>
            <select id="bk-size" name="size" defaultValue="" aria-invalid={!!errors.size} aria-describedby={errors.size ? 'e-size' : undefined}><option value="" disabled>Choose one</option>{SIZES.map(s => <option key={s}>{s}</option>)}</select>
            {errors.size && <small id="e-size" className="bk-err">{errors.size}</small>}
          </div>
          <div className="field bk-wide"><label htmlFor="bk-goal">What do you want to solve? <span>Optional</span></label><textarea id="bk-goal" name="goal" rows={3} /></div>
          {failed && <p className="bk-fail" role="alert">{failed}</p>}
          <button className="sbtn pri bk-submit" type="submit" disabled={sending}>{sending ? 'Booking' : 'Book the demo'}</button>
        </form>
      )}

      {step === 'done' && slot && (
        <div className="bk-done">
          <p>Your demo is booked for <b>{longDate(slot)} at {time(slot)}</b>. We will email the call link to you before the call.</p>
          <div className="s-ctas"><button className="sbtn pri" onClick={download}>Add to your calendar</button><a className="sbtn" href="/login">Open the live demo</a></div>
        </div>
      )}
    </div>
  );
}
