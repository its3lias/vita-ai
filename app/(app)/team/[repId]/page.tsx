'use client';
import Link from 'next/link';
import { IconChevronLeft } from '@/components/icons';
import { useMemo, useState } from 'react';
import { useApp, useColors } from '@/components/AppProvider';
import { Card, Kpi, Legend, Seg, Strip } from '@/components/ui';
import { Combo } from '@/components/charts';
import { bucketSize, periodDays, repById, repRows, repTotal, series, setLog, setterPace, type GroupBy, type RepRow, type SetStatus } from '@/lib/metrics';
import { fp, initials, money, num, pct, ratio, shortDate } from '@/lib/format';
import { rangeById } from '@/lib/range';
import type { Dataset, Day, ProfileMeta, Rep, RepMetrics } from '@/lib/types';

export default function RepPage({ params }: { params: { repId: string } }) {
  const { ds, days, range } = useApp();
  const C = useColors();
  const [by, setBy] = useState<GroupBy>('day');
  const rep = repById(ds, params.repId);
  if (!rep) return <div className="empty">That rep does not exist. <Link href="/team">Back to the team</Link></div>;

  const win = periodDays(ds, days), prevWin = periodDays(ds, days, days);
  const x = repTotal(win, rep.id), p = repTotal(prevWin, rep.id);
  const rows = repRows(win, rep.id, by);
  const peers = ds.reps.filter(r => r.role === rep.role);
  const isSetter = rep.role === 'setter';
  const L = ds.org.profile;

  const chartDays = periodDays(ds, Math.max(days, 14));
  const size = bucketSize(chartDays.length);
  const data = series(chartDays, isSetter
    ? { a: d => d.reps[rep.id]?.booked || 0, b: d => d.reps[rep.id]?.connects || 0 }
    : { a: d => d.reps[rep.id]?.showed || 0, b: d => d.reps[rep.id]?.closed || 0 },
  ).map(r => ({ ...r, target: isSetter ? rep.target * size : 0 }));

  return (
    <>
      <Link href="/team" className="back"><IconChevronLeft size={14} />Sales team</Link>
      <div className="rephead">
        <span className="av lg">{initials(rep.name)}</span>
        <div>
          <h2>{rep.name}</h2>
          <div className="role">{isSetter ? `${L.labels.setter} · target ${rep.target} sets a day · ${money(rep.cashGoal || 0)} a month collected` : `${L.labels.closer} · target ${rep.target} closes a week`} · {rangeById(range).label.toLowerCase()} view</div>
        </div>
        <div className="peers">
          {peers.map(r => <Link key={r.id} href={`/team/${r.id}`} className={r.id === rep.id ? 'on' : ''}>{r.name.split(' ')[0]}</Link>)}
        </div>
      </div>

      {isSetter ? <SetterKpis x={x} p={p} days={days} rep={rep} msgs={L.labels.dms} pays={L.payments} /> : <CloserKpis x={x} p={p} days={days} pays={L.payments} />}

      {isSetter && <Production ds={ds} rep={rep} />}

      <Card title={isSetter ? 'Sets and connects' : 'Calls taken and closes'} meta={days < 14 ? 'Last 14 days for context' : size === 1 ? 'Daily' : size === 7 ? 'Weekly' : 'Monthly'}>
        <Combo data={data} line={C['--line']} series={[
          // One accent per chart: sets for a setter, closes for a closer
          { key: 'a', label: isSetter ? 'Sets' : 'Calls taken', color: isSetter ? C['--red'] : C['--muted'], opacity: isSetter ? 0.7 : 0.35 },
          { key: 'b', label: isSetter ? 'Connects' : 'Closes', color: isSetter ? C['--muted'] : C['--red'], kind: 'line' },
          ...(isSetter ? [{ key: 'target', label: 'Target', color: C['--faint'], kind: 'line' as const, dashed: true }] : []),
        ]} />
        <Legend items={[
          { label: isSetter ? 'Sets' : 'Calls taken', color: isSetter ? 'var(--red)' : 'var(--muted)', opacity: isSetter ? 0.7 : 0.35 },
          { label: isSetter ? 'Connects' : 'Closes', color: isSetter ? 'var(--muted)' : 'var(--red)' },
          ...(isSetter ? [{ label: `Target (${rep.target}/day)`, color: 'var(--faint)' }] : []),
        ]} />
      </Card>

      <Card title={by === 'day' ? 'Every day' : by === 'week' ? 'Week by week' : 'Month by month'}
        right={<Seg label="Group rows by" value={by} onChange={setBy} options={[{ id: 'day', label: 'Day' }, { id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }]} />}>
        <div className="tw tall">
          {isSetter ? <SetterTable rows={rows} total={x} rep={rep} by={by} L={L} /> : <CloserTable rows={rows} total={x} />}
        </div>
        <p className="note">Newest first. {by === 'day' ? 'Weekends are dimmed. ' : ''}{isSetter ? `Units are closed deals by offer: ${L.offers.map((o: ProfileMeta['offers'][number]) => `${o.name} ${o.price}`).join(', ')}. ` : ''}Change the period with the range buttons at the top.</p>
      </Card>

      {isSetter && <SetLog ds={ds} days={win} rep={rep} />}
    </>
  );
}

function SetterKpis({ x, p, days, rep, msgs, pays }: { x: RepMetrics; p: RepMetrics; days: number; rep: Rep; msgs: string; pays: string }) {
  const pd = x.booked / days;
  return (
    <>
      <div className="kpis">
        <Kpi hero label="Appointments set" value={num(x.booked)} cur={x.booked} prev={p.booked} days={days} />
        <Kpi label="Sets per day" value={pd.toFixed(1)} note={`target ${rep.target} · ${pd >= rep.target ? 'on track' : 'below'}`} />
        <Kpi label="Show rate of sets" value={fp(pct(x.showed, x.booked))} cur={pct(x.showed, x.booked)} prev={pct(p.showed, p.booked)} days={days} />
        <Kpi label="Cash collected" value={money(x.cash, true)} cur={x.cash} prev={p.cash} days={days} sig={`Matched to ${pays}`} />
      </div>
      <Strip days={days} items={[
        { label: 'Dials', value: num(x.dials), cur: x.dials, prev: p.dials },
        { label: msgs, value: num(x.dms), cur: x.dms, prev: p.dms },
        { label: 'Connects', value: num(x.connects), cur: x.connects, prev: p.connects },
        { label: 'Closes from sets', value: num(x.closed), cur: x.closed, prev: p.closed },
      ]} />
    </>
  );
}

function CloserKpis({ x, p, days, pays }: { x: RepMetrics; p: RepMetrics; days: number; pays: string }) {
  return (
    <>
      <div className="kpis">
        <Kpi hero label="Cash collected" value={money(x.cash, true)} cur={x.cash} prev={p.cash} days={days} sig={`Matched to ${pays}`} />
        <Kpi label="Close rate" value={fp(pct(x.closed, x.showed))} cur={pct(x.closed, x.showed)} prev={pct(p.closed, p.showed)} days={days} />
        <Kpi label="Closes" value={num(x.closed)} cur={x.closed} prev={p.closed} days={days} />
        <Kpi label="Average deal" value={x.closed ? money(x.rev / x.closed) : 'n/a'} cur={ratio(x.rev, x.closed)} prev={ratio(p.rev, p.closed)} days={days} />
      </div>
      <Strip days={days} items={[
        { label: 'Calls on calendar', value: num(x.booked), cur: x.booked, prev: p.booked },
        { label: 'Calls taken', value: num(x.showed), cur: x.showed, prev: p.showed },
        { label: 'No-show rate', value: fp(pct(x.noShows, x.booked)), cur: pct(x.noShows, x.booked), prev: pct(p.noShows, p.booked), goodUp: false },
        { label: 'Offers made', value: num(x.offers), cur: x.offers, prev: p.offers },
      ]} />
    </>
  );
}

function SetterTable({ rows, total, rep, by, L }: { rows: RepRow[]; total: RepMetrics; rep: Rep; by: GroupBy; L: ProfileMeta }) {
  return (
    <table className="sheet">
      <thead><tr><th>{by === 'day' ? 'Day' : by === 'week' ? 'Week' : 'Month'}</th><th>Dials</th><th>{L.labels.dms}</th><th>Connects</th><th>Sets</th><th>Target</th><th>Shows</th><th>Closes</th>{L.offers.map(o => <th key={o.key} className="u">{o.name}</th>)}<th>Sales</th><th>Cash</th></tr></thead>
      <tbody>
        <tr className="total"><td>Total</td><td>{num(total.dials)}</td><td>{num(total.dms)}</td><td>{num(total.connects)}</td><td>{num(total.booked)}</td><td></td><td>{num(total.showed)}</td><td>{num(total.closed)}</td><td className="u">{num(total.intro)}</td><td className="u">{num(total.core)}</td><td className="u">{num(total.premium)}</td><td>{money(total.rev)}</td><td>{money(total.cash)}</td></tr>
        {rows.map(r => {
          const goal = rep.target * r.days, hit = r.booked >= goal;
          return (
            <tr key={r.key} className={r.weekend ? 'wk' : ''}>
              <td>{r.label}</td><td>{num(r.dials)}</td><td>{num(r.dms)}</td><td>{num(r.connects)}</td><td>{num(r.booked)}</td>
              {r.weekend ? <td /> : <td className={hit ? 'good' : 'bad'} title={hit ? 'Target hit' : 'Below target'}>{goal % 1 ? goal.toFixed(1) : num(goal)}</td>}
              <td>{num(r.showed)}</td><td>{num(r.closed)}</td>
              <td className="u">{r.intro || ''}</td><td className="u">{r.core || ''}</td><td className="u">{r.premium || ''}</td>
              <td>{r.rev ? money(r.rev) : ''}</td><td>{r.cash ? money(r.cash) : ''}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Month to date production, laid out like the setter's production sheet footer. */
function Production({ ds, rep }: { ds: Dataset; rep: Rep }) {
  const P = useMemo(() => setterPace(ds, rep.id), [ds, rep.id]);
  const monthShare = P.dayOfMonth / P.daysInMonth;
  const collected = P.goal ? P.cash.done / P.goal : 0;
  const status = P.pace >= 1 ? 'ahead of pace' : P.pace >= 0.9 ? 'on pace' : 'behind pace';
  const fmtNeed = (v: number) => (v >= 10 || v === 0 ? num(v) : v.toFixed(1));
  return (
    <Card title={`${P.monthLabel} production`} meta={`Month to date · ${P.daysLeft} ${P.daysLeft === 1 ? 'day' : 'days'} left`}>
      <div className="pace">
        <div className="pace-h">
          <div><span className="pace-v">{money(P.cash.done)}</span><span className="pace-of"> of {money(P.goal)} collections target</span></div>
          <span className={`pace-s ${P.pace >= 0.9 ? 'good' : 'bad'}`}>{fp(collected * 100)} collected, {status}</span>
        </div>
        <div className="pace-bar" aria-hidden="true">
          <div className="fill" style={{ width: `${Math.min(100, collected * 100)}%`, background: P.pace >= 0.9 ? 'var(--green)' : 'var(--red)' }} />
          <i style={{ left: `${monthShare * 100}%` }} title="Where you should be today" />
        </div>
        <div className="pace-l"><span>Day {P.dayOfMonth} of {P.daysInMonth}</span><span>The tick is where the month says you should be</span></div>
      </div>
      <div className="tw"><table className="sheet prod">
        <thead><tr><th></th>{P.cols.map(c => <th key={c.key}>{c.key === 'dms' ? ds.org.profile.labels.dms : c.label}</th>)}<th>Sales</th><th>Cash</th></tr></thead>
        <tbody>
          <tr><td>Done so far</td>{P.cols.map(c => <td key={c.key}>{num(c.done)}</td>)}<td>{money(P.done.rev)}</td><td>{money(P.cash.done)}</td></tr>
          <tr><td>Monthly target</td>{P.cols.map(c => <td key={c.key}>{num(c.target)}</td>)}<td>{money(P.salesGoal)}</td><td>{money(P.goal)}</td></tr>
          <tr><td>Remaining</td>{P.cols.map(c => <td key={c.key} className={c.remaining ? '' : 'good'}>{c.remaining ? num(c.remaining) : 'Hit'}</td>)}<td className={P.sales.remaining ? '' : 'good'}>{P.sales.remaining ? money(P.sales.remaining) : 'Hit'}</td><td className={P.cash.remaining ? '' : 'good'}>{P.cash.remaining ? money(P.cash.remaining) : 'Hit'}</td></tr>
          <tr className="emph"><td>Needed per day</td>{P.cols.map(c => <td key={c.key}>{c.remaining ? fmtNeed(c.perDay) : ''}</td>)}<td>{P.sales.remaining ? money(P.sales.perDay) : ''}</td><td>{P.cash.remaining ? money(P.cash.perDay) : ''}</td></tr>
          <tr className="muted"><td>Each one is worth</td>{P.cols.map(c => <td key={c.key}>{c.worth ? money(c.worth) : ''}</td>)}<td></td><td></td></tr>
        </tbody>
      </table></div>
      <p className="note">Targets are worked back from the collections target using what each activity has been worth to {rep.name.split(' ')[0]} over the last 90 days ({fp(P.collectRate * 100)} of sales collected).</p>
    </Card>
  );
}

const STATUS_CLASS: Record<SetStatus, string> = { Closed: 'good', 'Follow up': '', Decline: 'dim', 'Not qualified': 'dim', 'No show': 'bad', Rescheduled: 'warn' };
type Filter = 'all' | 'Closed' | 'Follow up' | 'No show';

/** Every appointment the setter booked, like the Appointment Sets tab. */
function SetLog({ ds, days, rep }: { ds: Dataset; days: Day[]; rep: Rep }) {
  const all = useMemo(() => setLog(ds, days, rep.id), [ds, days, rep.id]);
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(40);
  const rows = filter === 'all' ? all : all.filter(r => r.status === filter || (filter === 'No show' && r.status === 'Rescheduled'));
  const count = (st: SetStatus) => all.filter(r => r.status === st).length;
  return (
    <Card title="Appointment sets" right={
      <Seg label="Filter sets" value={filter} onChange={v => { setFilter(v); setLimit(40); }} options={[
        { id: 'all', label: `All ${all.length}` },
        { id: 'Closed', label: `Closed ${count('Closed')}` },
        { id: 'Follow up', label: `Follow up ${count('Follow up')}` },
        { id: 'No show', label: `No show ${count('No show') + count('Rescheduled')}` },
      ]} />}>
      <div className="tw tall"><table className="sheet log-t">
        <thead><tr><th>Set on</th><th>Prospect</th><th>{ds.org.profile.labels.closer}</th><th>Call</th><th>Status</th><th>Offer</th><th>Contract</th><th>Collected</th></tr></thead>
        <tbody>
          {rows.slice(0, limit).map(r => (
            <tr key={r.id}>
              <td>{shortDate(r.setDate)}</td><td>{r.prospect}</td><td>{r.closer.split(' ')[0]}</td><td>{shortDate(r.callDate)}</td>
              <td className={`st-t ${STATUS_CLASS[r.status]}`}>{r.status}</td>
              <td>{r.product}</td><td>{r.contract ? money(r.contract) : ''}</td><td>{r.collected ? money(r.collected) : ''}</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={8} className="empty">No sets in this period.</td></tr>}
        </tbody>
      </table></div>
      <div className="log-f">
        <p className="note">Newest first. Status comes from the calendar and the {ds.org.profile.labels.closer.toLowerCase()}&apos;s call outcome; collected is matched to {ds.org.profile.payments}.</p>
        {rows.length > limit && <button className="sbtn ghost" onClick={() => setLimit(l => l + 60)}>Show more ({rows.length - limit})</button>}
      </div>
    </Card>
  );
}

function CloserTable({ rows, total }: { rows: RepRow[]; total: RepMetrics }) {
  return (
    <table>
      <thead><tr><th>Period</th><th>On calendar</th><th>Taken</th><th>No-shows</th><th>Offers</th><th>Closes</th><th>Close rate</th><th>Revenue</th><th>Cash</th></tr></thead>
      <tbody>
        <tr className="total"><td>Total</td><td>{num(total.booked)}</td><td>{num(total.showed)}</td><td>{num(total.noShows)}</td><td>{num(total.offers)}</td><td>{num(total.closed)}</td><td>{fp(pct(total.closed, total.showed))}</td><td>{money(total.rev)}</td><td>{money(total.cash)}</td></tr>
        {rows.map(r => (
          <tr key={r.key} className={r.weekend ? 'wk' : ''}>
            <td>{r.label}</td><td>{num(r.booked)}</td><td>{num(r.showed)}</td><td>{num(r.noShows)}</td><td>{num(r.offers)}</td><td>{num(r.closed)}</td>
            <td>{r.showed ? fp(pct(r.closed, r.showed)) : 'n/a'}</td><td>{money(r.rev)}</td><td>{money(r.cash)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
