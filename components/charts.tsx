'use client';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { money, num } from '@/lib/format';

type Row = { label: string } & Record<string, number | string>;
export interface SeriesDef { key: string; label: string; color: string; kind?: 'bar' | 'line' | 'area'; dashed?: boolean; opacity?: number }

const fmtFor = (isMoney: boolean) => (v: number) => (isMoney ? money(v, true) : num(v));

function Tip({ active, payload, label, isMoney }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; isMoney: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="tt">
      <div style={{ color: 'var(--muted)' }}>{label}</div>
      {payload.map(p => (
        <div className="r" key={p.name}><i style={{ background: p.color }} />{p.name}: {isMoney ? money(p.value) : Number.isInteger(p.value) ? num(p.value) : p.value.toFixed(1)}</div>
      ))}
    </div>
  );
}

const axes = (line: string, isMoney: boolean) => [
  <CartesianGrid key="g" vertical={false} stroke={line} />,
  <XAxis key="x" dataKey="label" tickLine={false} axisLine={{ stroke: line }} minTickGap={18} />,
  <YAxis key="y" tickLine={false} axisLine={false} width={isMoney ? 58 : 40} tickFormatter={fmtFor(isMoney)} allowDecimals={false} />,
];

/** Bars, lines and areas on one chart. */
export function Combo({ data, series, line, isMoney = false, height = 260, stacked = false }: {
  data: Row[]; series: SeriesDef[]; line: string; isMoney?: boolean; height?: number; stacked?: boolean;
}) {
  if (!line) return <div className="chart" style={{ height }} />;
  return (
    <div className="chart" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
          {axes(line, isMoney)}
          <Tooltip content={<Tip isMoney={isMoney} />} cursor={{ fill: 'rgba(127,127,127,.08)' }} />
          {series.map(s =>
            s.kind === 'line' ? (
              <Line key={s.key} type="linear" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} strokeDasharray={s.dashed ? '5 5' : undefined} isAnimationActive={false} />
            ) : s.kind === 'area' ? (
              <Area key={s.key} type="linear" dataKey={s.key} name={s.label} stroke={s.color} fill={s.color} fillOpacity={s.opacity ?? 0.12} strokeWidth={2} strokeDasharray={s.dashed ? '4 4' : undefined} isAnimationActive={false} />
            ) : (
              <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} fillOpacity={s.opacity ?? 1} radius={0} stackId={stacked ? 's' : undefined} isAnimationActive={false} />
            ),
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export { Area, AreaChart, Bar, BarChart, Line, LineChart };
