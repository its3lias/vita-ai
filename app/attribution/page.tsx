'use client';
import { useApp, useColors } from '@/components/AppProvider';
import { Card, Legend, Seg, roiClass } from '@/components/ui';
import { Combo } from '@/components/charts';
import { aggregate, attributed, dayChannel, periodDays, platformStats, series } from '@/lib/metrics';
import { fp, money, num, pct, ratio } from '@/lib/format';
import type { AttributionModel } from '@/lib/types';

const NOTES: Record<AttributionModel, string> = {
  last: 'Last touch credits the channel that booked the call.',
  first: 'First touch credits the channel where the buyer first entered the system. Ad leads later worked by email, calls or other channels are credited back to ads.',
  linear: 'Linear splits credit across every channel the buyer touched before closing.',
};

export default function Attribution() {
  const { ds, days, model, setModel } = useApp();
  const C = useColors();
  const cur = aggregate(ds, periodDays(ds, days)), T = cur.total;
  const att = attributed(ds, cur, model);
  const totRev = ds.channels.reduce((s, c) => s + att[c.id].rev, 0) || 1;
  const L = ds.org.profile;
  const m = platformStats(ds, cur, L.platform), tk = platformStats(ds, cur, L.platform2);
  const dec = model === 'last' ? 0 : 1;
  const chartDays = periodDays(ds, Math.max(days, 14));
  const fns = Object.fromEntries(ds.channels.map(c => [c.id, (d: Parameters<typeof dayChannel>[0]) => dayChannel(d, c.id, 'rev')]));
  const data = series(chartDays, fns);

  return (
    <>
      <Card title="Revenue by channel" right={
        <Seg label="Attribution model" value={model} onChange={setModel}
          options={[{ id: 'last', label: 'Last touch' }, { id: 'first', label: 'First touch' }, { id: 'linear', label: 'Linear' }]} />}>
        <div className="tw"><table>
          <thead><tr><th>Channel</th><th>Cost</th><th>Leads</th><th>Booked</th><th>Closes</th><th>Revenue</th><th>Cash</th><th>Cost per close</th><th>Cash ROI</th><th>Share</th></tr></thead>
          <tbody>
            {ds.channels.map(c => {
              const t = cur.ch[c.id], a = att[c.id];
              const roi = t.cost ? a.cash / t.cost : null;
              return (
                <tr key={c.id}>
                  <td><span className="dot" style={{ display: 'inline-block', background: `var(--c-${c.id})`, margin: '0 8px 0 0' }} />{c.name}</td>
                  <td>{money(t.cost)}</td><td>{num(t.lead)}</td><td>{num(t.booked)}</td><td>{a.closed.toFixed(dec)}</td>
                  <td>{money(a.rev)}</td><td>{money(a.cash)}</td><td>{t.cost && a.closed ? money(t.cost / a.closed) : 'n/a'}</td>
                  <td className={roiClass(roi)}>{roi === null ? 'No cost' : roi.toFixed(1) + 'x'}</td><td>{fp(pct(a.rev, totRev))}</td>
                </tr>
              );
            })}
            <tr className="total"><td>Total</td><td>{money(T.cost)}</td><td>{num(T.lead)}</td><td>{num(T.booked)}</td><td>{num(T.closed)}</td><td>{money(T.rev)}</td><td>{money(T.cash)}</td><td>{T.closed ? money(T.cost / T.closed) : 'n/a'}</td><td>{ratio(T.cash, T.cost).toFixed(1)}x</td><td>100%</td></tr>
          </tbody>
        </table></div>
        <p className="note">{NOTES[model]}</p>
      </Card>

      <div className="g2">
        <Card title="Revenue over time by channel" meta={days < 14 ? 'Last 14 days for context' : 'Last touch'}>
          <Combo data={data} line={C['--line']} isMoney stacked series={ds.channels.map(c => ({ key: c.id, label: c.name, color: C[`--c-${c.id}`], opacity: c.id === 'ads' ? 1 : 0.45 }))} />
          <Legend items={ds.channels.map(c => ({ label: c.name, color: `var(--c-${c.id})`, opacity: c.id === 'ads' ? 1 : 0.45 }))} />
        </Card>
        <Card title="Platform says vs Vita verified" meta={`${L.platform} campaigns`}>
          <div className="cmp">
            <div className="cell"><div className="cl">Leads, per {L.platform}</div><div className="cv">{num(m.reportedLeads)}</div></div>
            <div className="cell v"><div className="cl">Leads, verified</div><div className="cv">{num(m.verifiedLeads)}</div></div>
            <div className="cell"><div className="cl">Cost per lead, per {L.platform}</div><div className="cv">{money(ratio(m.cost, m.reportedLeads))}</div></div>
            <div className="cell v"><div className="cl">Cost per lead, verified</div><div className="cv">{money(ratio(m.cost, m.verifiedLeads))}</div></div>
            <div className="cell"><div className="cl">ROAS, per {L.platform}</div><div className="cv">{ratio(m.reportedRev, m.cost).toFixed(2)}x</div></div>
            <div className="cell v"><div className="cl">ROAS, {L.payments} matched</div><div className="cv">{ratio(m.rev, m.cost).toFixed(2)}x</div></div>
          </div>
          <p className="note">Vita drops duplicate and junk form fills, then matches each lead to a CRM contact and a {L.payments} payment. {L.platform2}: {num(tk.reportedLeads)} reported, {num(tk.verifiedLeads)} verified.</p>
        </Card>
      </div>
    </>
  );
}
