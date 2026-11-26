'use client';
import { useRouter } from 'next/navigation';
import { IconChevronRight } from '@/components/icons';
import { useApp, useColors } from '@/components/AppProvider';
import { Card, Kpi, Legend } from '@/components/ui';
import { Combo } from '@/components/charts';
import { aggregate, bucketSize, periodDays, series, setterPace } from '@/lib/metrics';
import { fp, initials, money, num, pct, shortDate } from '@/lib/format';


export default function Team() {
  const { ds, days } = useApp();
  const C = useColors();
  const router = useRouter();
  const cur = aggregate(ds, periodDays(ds, days)), prev = aggregate(ds, periodDays(ds, days, days));
  const setters = ds.reps.filter(r => r.role === 'setter'), closers = ds.reps.filter(r => r.role === 'closer');
  const sum = (a: typeof cur, ids: string[], k: 'booked' | 'dials' | 'cash') => ids.reduce((s, id) => s + a.reps[id][k], 0);
  const sIds = setters.map(r => r.id), cIds = closers.map(r => r.id);
  const setterBooked = sum(cur, sIds, 'booked');

  // Daily setter numbers swing with weekends, so the daily view shows a 7 day average per day.
  const chartN = Math.max(days, 14);
  const chartDays = periodDays(ds, chartN);
  const size = bucketSize(chartDays.length);
  const target = setters[0]?.target || 2;
  const data = size === 1
    ? chartDays.map((d, i) => {
        const win = periodDays(ds, 7, chartN - 1 - i);
        const row: Record<string, number | string> = { label: shortDate(d.date), target };
        setters.forEach(r => (row[r.id] = Math.round((win.reduce((s, x) => s + (x.reps[r.id]?.booked || 0), 0) / 7) * 10) / 10));
        return row as { label: string } & Record<string, number>;
      })
    : series(chartDays, Object.fromEntries(setters.map(r => [r.id, (d: (typeof chartDays)[number]) => d.reps[r.id]?.booked || 0]))).map(row => ({ ...row, target: target * size }));
  const go = (id: string) => router.push(`/team/${id}`);
  const L = ds.org.profile.labels;
  // One accent: the setter behind target. Everyone else sits in neutral steps.
  const lineColor = (i: number) => (i === setters.length - 1 ? '--red' : i === 0 ? '--fg' : '--muted');
  const mtd = Object.fromEntries(setters.map(r => [r.id, setterPace(ds, r.id)]));
  const monthName = mtd[setters[0]?.id]?.monthLabel || 'Month';

  return (
    <>
      <div className="kpis">
        <Kpi label={`Appointments set by ${L.setters}`} value={num(setterBooked)} cur={setterBooked} prev={sum(prev, sIds, 'booked')} days={days} />
        <Kpi label="Self-booked from funnels" value={num(cur.selfBooked)} cur={cur.selfBooked} prev={prev.selfBooked} days={days} />
        <Kpi label="Dials" value={num(sum(cur, sIds, 'dials'))} cur={sum(cur, sIds, 'dials')} prev={sum(prev, sIds, 'dials')} days={days} />
        <Kpi label={`${L.closer} cash`} value={money(sum(cur, cIds, 'cash'), true)} cur={sum(cur, cIds, 'cash')} prev={sum(prev, cIds, 'cash')} days={days} />
      </div>

      <Card title={L.setters} meta={`Click a rep for their production sheet · target ${setters[0]?.target} sets a day`}>
        <div className="tw"><table>
          <thead><tr><th>Rep</th><th>Dials</th><th>{L.dms}</th><th>Sets</th><th>Sets per day</th><th>vs target</th><th>Show rate</th><th>Closes</th><th>Cash</th><th>{monthName} collected</th></tr></thead>
          <tbody>
            {setters.map(r => {
              const x = cur.reps[r.id], pd = x.booked / cur.n, ok = pd >= r.target;
              return (
                <tr key={r.id} className="click" onClick={() => go(r.id)} tabIndex={0} onKeyDown={e => e.key === 'Enter' && go(r.id)}>
                  <td><span className="av">{initials(r.name)}</span>{r.name}<span className="chev"><IconChevronRight size={14} /></span></td>
                  <td>{num(x.dials)}</td><td>{num(x.dms)}</td><td>{num(x.booked)}</td>
                  <td className={ok ? 'good' : 'bad'}>{pd.toFixed(1)}</td>
                  <td><div className="prog"><div className="track"><div className="fill" style={{ width: `${Math.min(100, (pd / r.target) * 100)}%`, background: ok ? 'var(--green)' : 'var(--red)' }} /></div>{fp((pd / r.target) * 100)}</div></td>
                  <td>{fp(pct(x.showed, x.booked))}</td><td>{num(x.closed)}</td><td>{money(x.cash)}</td>
                  <td className={mtd[r.id].pace >= 0.9 ? 'good' : 'bad'}>{money(mtd[r.id].cash.done, true)} / {money(mtd[r.id].goal, true)}</td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      </Card>

      <div className="g2e">
        <Card title={`Sets per ${L.setter}`} meta={days < 14 ? 'Last 14 days for context' : size === 1 ? 'Sets per day, 7 day average' : size === 7 ? 'Weekly' : 'Monthly'}>
          <Combo data={data} line={C['--line']} series={[
            ...setters.map((r, i) => ({ key: r.id, label: r.name, color: C[lineColor(i)], kind: 'line' as const })),
            { key: 'target', label: 'Target', color: C['--faint'], kind: 'line' as const, dashed: true },
          ]} />
          <Legend items={[...setters.map((r, i) => ({ label: r.name, color: `var(${lineColor(i)})` })), { label: 'Target', color: 'var(--faint)' }]} />
        </Card>
        <Card title={L.closers} meta="Click for daily numbers">
          <div className="tw"><table style={{ minWidth: 400 }}>
            <thead><tr><th>Rep</th><th>Calls taken</th><th>Closes</th><th>Close rate</th><th>Cash</th></tr></thead>
            <tbody>
              {closers.map(r => {
                const x = cur.reps[r.id];
                return (
                  <tr key={r.id} className="click" onClick={() => go(r.id)} tabIndex={0} onKeyDown={e => e.key === 'Enter' && go(r.id)}>
                    <td><span className="av">{initials(r.name)}</span>{r.name}<span className="chev"><IconChevronRight size={14} /></span></td>
                    <td>{num(x.showed)}</td><td>{num(x.closed)}</td><td>{fp(pct(x.closed, x.showed))}</td><td>{money(x.cash)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
          <p className="note">Calls taken and closes come from the calendar and CRM. Cash is matched to {ds.org.profile.payments}, so a rep only gets credit for money that landed.</p>
        </Card>
      </div>
    </>
  );
}
