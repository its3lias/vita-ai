'use client';
import { useApp, useColors } from '@/components/AppProvider';
import { Card, Funnel, Insights, Kpi, Legend } from '@/components/ui';
import { Combo } from '@/components/charts';
import { aggregate, attributed, dayTotal, insights, periodDays, series } from '@/lib/metrics';
import { fp, money, num, pct, ratio } from '@/lib/format';

export default function Overview() {
  const { ds, days } = useApp();
  const C = useColors();
  const cur = aggregate(ds, periodDays(ds, days)), prev = aggregate(ds, periodDays(ds, days, days));
  const T = cur.total, P = prev.total;
  const att = attributed(ds, cur, 'last');
  const ordered = [...ds.channels].sort((a, b) => att[b.id].rev - att[a.id].rev);
  const chartDays = periodDays(ds, Math.max(days, 14));
  // Running totals: the gap between the two lines is money contracted but not collected yet
  let cc = 0, rr = 0;
  const data = series(chartDays, { cash: d => dayTotal(ds, d, 'cash'), rev: d => dayTotal(ds, d, 'rev') })
    .map(r => ({ ...r, cash: (cc += r.cash), rev: (rr += r.rev) }));
  const pays = ds.org.profile.payments;
  const delta = (c: number, p: number, goodUp = true) => {
    if (!p) return null;
    const ch = ((c - p) / Math.abs(p)) * 100;
    const good = goodUp ? ch >= 0 : ch <= 0;
    return <span className={`d ${good ? 'good' : 'bad'}`}>{ch >= 0 ? '+' : '\u2212'}{Math.abs(ch).toFixed(1)}%</span>;
  };

  return (
    <>
      <div className="kpis">
        <Kpi hero label="Cash collected" value={money(T.cash, true)} cur={T.cash} prev={P.cash} days={days} sig={`Matched to ${pays}`} />
        <Kpi label="Revenue contracted" value={money(T.rev, true)} cur={T.rev} prev={P.rev} days={days} />
        <Kpi label="Blended ROAS" value={ratio(T.rev, T.cost).toFixed(2) + 'x'} cur={ratio(T.rev, T.cost)} prev={ratio(P.rev, P.cost)} days={days} />
        <Kpi label="Cost per close" value={T.closed ? money(T.cost / T.closed) : 'No closes'} cur={ratio(T.cost, T.closed)} prev={ratio(P.cost, P.closed)} goodUp={false} days={days} />
      </div>

      <div className="g2">
        <Card title="Cash collected, running total" meta={days < 14 ? 'Last 14 days for context' : `Against revenue contracted · matched to ${pays}`}>
          <Combo data={data} line={C['--line']} isMoney height={300} series={[
            { key: 'cash', label: 'Cash collected', color: C['--red'], kind: 'area', opacity: 0.06 },
            { key: 'rev', label: 'Revenue contracted', color: C['--faint'], kind: 'line', dashed: true },
          ]} />
          <Legend items={[{ label: 'Cash collected', color: 'var(--red)' }, { label: 'Revenue contracted', color: 'var(--faint)' }]} />
        </Card>
        <Card title="Where revenue came from" meta="Last touch">
          <div className="bars">
            {ordered.map(c => (
              <div className="bar" key={c.id}>
                <div className="bt"><span>{c.name}</span><span>{money(att[c.id].rev, true)} · {fp(pct(att[c.id].rev, T.rev))}</span></div>
                <div className="track"><div className="fill" style={{ width: `${pct(att[c.id].rev, T.rev)}%`, background: c.id === ordered[0].id ? 'var(--red)' : 'var(--line2)' }} /></div>
              </div>
            ))}
          </div>
          <p className="note">{num(T.closed)} closes across {ds.channels.length} channels. Open Revenue attribution to switch models.</p>
        </Card>
      </div>

      <div className="g2e">
        <Card title="Lead to close" meta="All channels">
          <Funnel rows={[['Leads', T.lead], ['Booked', T.booked], ['Showed', T.showed], ['Closed', T.closed]]} />
          <dl className="mlist">
            <dt>Leads</dt><dd>{num(T.lead)}</dd><dd>{delta(T.lead, P.lead)}</dd>
            <dt>Booked calls</dt><dd>{num(T.booked)}</dd><dd>{delta(T.booked, P.booked)}</dd>
            <dt>Show rate</dt><dd>{fp(pct(T.showed, T.booked))}</dd><dd>{delta(pct(T.showed, T.booked), pct(P.showed, P.booked))}</dd>
            <dt>Close rate</dt><dd>{fp(pct(T.closed, T.showed))}</dd><dd>{delta(pct(T.closed, T.showed), pct(P.closed, P.showed))}</dd>
            <dt>Cost per lead</dt><dd>{money(ratio(T.cost, T.lead))}</dd><dd>{delta(ratio(T.cost, T.lead), ratio(P.cost, P.lead), false)}</dd>
            <dt>Cost per booked call</dt><dd>{money(ratio(T.cost, T.booked))}</dd><dd>{delta(ratio(T.cost, T.booked), ratio(P.cost, P.booked), false)}</dd>
            <dt>Average deal</dt><dd>{money(ratio(T.rev, T.closed))}</dd><dd>{delta(ratio(T.rev, T.closed), ratio(P.rev, P.closed))}</dd>
            <dt>Total cost</dt><dd>{money(T.cost, true)}</dd><dd>{delta(T.cost, P.cost, false)}</dd>
          </dl>
          <p className="note">Changes are {days === 1 ? 'vs yesterday' : `vs the prior ${days} days`}.</p>
        </Card>
        <Card title="Vita insights" meta="Generated from this period">
          <Insights items={insights(ds, cur, prev)} />
        </Card>
      </div>
    </>
  );
}
