'use client';
import { useApp, useColors } from '@/components/AppProvider';
import { Card, Funnel, Kpi, Legend, Strip, roiClass } from '@/components/ui';
import { Combo } from '@/components/charts';
import { aggregate, channelBySlug, dayChannel, periodDays, platformStats, series } from '@/lib/metrics';
import { fp, money, num, pct, ratio } from '@/lib/format';

export default function ChannelPage({ params }: { params: { slug: string } }) {
  const { ds, days } = useApp();
  const C = useColors();
  const c = channelBySlug(ds, params.slug);
  if (!c) return <div className="empty">That channel does not exist.</div>;

  const cur = aggregate(ds, periodDays(ds, days)), prev = aggregate(ds, periodDays(ds, days, days));
  const T = cur.ch[c.id], P = prev.ch[c.id];
  const col = C[`--c-${c.id}`];
  const chartDays = periodDays(ds, Math.max(days, 14));
  const data = series(chartDays, { lead: d => dayChannel(d, c.id, 'lead'), booked: d => dayChannel(d, c.id, 'booked') });
  const L = ds.org.profile;
  const m = c.id === 'ads' ? platformStats(ds, cur, L.platform) : null;

  return (
    <>
      <p className="lead-sub">{c.blurb}</p>
      <div className="kpis">
        <Kpi hero label="Cash collected" value={money(T.cash, true)} cur={T.cash} prev={P.cash} days={days} sig={`Matched to ${L.payments}`} />
        <Kpi label="Closes" value={num(T.closed)} cur={T.closed} prev={P.closed} days={days} />
        {T.cost
          ? <Kpi label="Cash ROI" value={ratio(T.cash, T.cost).toFixed(1) + 'x'} cur={ratio(T.cash, T.cost)} prev={ratio(P.cash, P.cost)} days={days} />
          : <Kpi label="Close rate" value={fp(pct(T.closed, T.showed))} cur={pct(T.closed, T.showed)} prev={pct(P.closed, P.showed)} days={days} />}
        {T.cost
          ? <Kpi label="Cost per lead" value={money(ratio(T.cost, T.lead))} cur={ratio(T.cost, T.lead)} prev={ratio(P.cost, P.lead)} goodUp={false} days={days} />
          : <Kpi label="Show rate" value={fp(pct(T.showed, T.booked))} cur={pct(T.showed, T.booked)} prev={pct(P.showed, P.booked)} days={days} />}
      </div>
      <Strip days={days} items={[
        ...(T.cost ? [{ label: c.costLabel, value: money(T.cost, true), cur: T.cost, prev: P.cost, goodUp: false }] : []),
        { label: c.stages[0], value: num(T.top), cur: T.top, prev: P.top },
        { label: c.stages[2], value: num(T.lead), cur: T.lead, prev: P.lead },
        { label: 'Booked calls', value: num(T.booked), cur: T.booked, prev: P.booked },
      ]} />

      <div className="g2">
        <Card title={`${c.stages[2]} and booked calls`} meta={days < 14 ? 'Last 14 days for context' : undefined}>
          <Combo data={data} line={C['--line']} series={[
            { key: 'lead', label: c.stages[2], color: C['--faint'], opacity: 0.35 },
            { key: 'booked', label: 'Booked calls', color: col, kind: 'line' },
          ]} />
          <Legend items={[{ label: c.stages[2], color: 'var(--faint)', opacity: 0.35 }, { label: 'Booked calls', color: `var(--c-${c.id})` }]} />
        </Card>
        <Card title="Funnel" meta="Step conversion">
          <Funnel color={`var(--c-${c.id})`} rows={[[c.stages[0], T.top], [c.stages[1], T.mid], [c.stages[2], T.lead], ['Booked', T.booked], ['Showed', T.showed], ['Closed', T.closed]]} />
          <p className="note">{c.rates[0]} {fp(pct(T.mid, T.top))} · {c.rates[1]} {fp(pct(T.lead, T.mid))} · Show rate {fp(pct(T.showed, T.booked))}</p>
        </Card>
      </div>

      {m && (
        <Card title="Platform says vs Vita verified" meta={`${L.platform} only`}>
          <div className="cmp">
            <div className="cell"><div className="cl">Cost per lead, per {L.platform}</div><div className="cv">{money(ratio(m.cost, m.reportedLeads))}</div></div>
            <div className="cell v"><div className="cl">Cost per lead, verified</div><div className="cv">{money(ratio(m.cost, m.verifiedLeads))}</div></div>
            <div className="cell"><div className="cl">ROAS, per {L.platform}</div><div className="cv">{ratio(m.reportedRev, m.cost).toFixed(2)}x</div></div>
            <div className="cell v"><div className="cl">ROAS, {L.payments} matched</div><div className="cv">{ratio(m.rev, m.cost).toFixed(2)}x</div></div>
          </div>
        </Card>
      )}

      <Card title={c.id === 'calls' ? 'Call lists' : c.id === 'dms' ? 'Sources' : 'Campaigns'} meta={`${c.campaigns.length} active`}>
        <div className="tw"><table>
          <thead><tr><th>Name</th><th>Cost</th><th>{c.stages[0]}</th><th>{c.stages[2]}</th><th>Booked</th><th>Closes</th><th>Cash</th><th>Cost per close</th><th>Cash ROI</th></tr></thead>
          <tbody>
            {c.campaigns.map((cp, i) => {
              const t = cur.camp[c.id][i];
              const roi = t.cost ? t.cash / t.cost : null;
              return (
                <tr key={cp.id}>
                  <td>{cp.name}<span className="src">{cp.src}</span></td>
                  <td>{money(t.cost)}</td><td>{num(t.top)}</td><td>{num(t.lead)}</td><td>{num(t.booked)}</td><td>{num(t.closed)}</td><td>{money(t.cash)}</td>
                  <td>{t.cost ? (t.closed ? money(t.cost / t.closed) : 'No closes') : 'n/a'}</td>
                  <td className={roiClass(roi)}>{roi === null ? 'No cost' : roi.toFixed(1) + 'x'}</td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      </Card>
    </>
  );
}
