'use client';
import { num, fp, pct } from '@/lib/format';
import { priorLabel } from '@/lib/range';
import type { Insight } from '@/lib/metrics';

export function Delta({ cur, prev, goodUp = true }: { cur: number; prev: number; goodUp?: boolean }) {
  if (!prev || !isFinite(cur / prev)) return null;
  const ch = ((cur - prev) / Math.abs(prev)) * 100;
  if (Math.abs(ch) < 0.05) return <span className="d">0.0%</span>;
  const good = goodUp ? ch > 0 : ch < 0;
  return <span className={`d ${good ? 'good' : 'bad'}`}>{ch > 0 ? '+' : '\u2212'}{Math.abs(ch).toFixed(1)}%</span>;
}

export function Kpi({ label, value, cur, prev, goodUp = true, days, note, hero, sig }: {
  label: string; value: string; cur?: number; prev?: number; goodUp?: boolean; days?: number; note?: string; hero?: boolean; sig?: string;
}) {
  const showDelta = cur !== undefined && prev !== undefined && !!prev && isFinite(cur / prev);
  return (
    <div className={`kpi ${hero ? 'hero' : ''}`}>
      <div className="kl">{label}</div>
      <div className="kv">{value}</div>
      <div className="kd">
        {showDelta ? <><Delta cur={cur!} prev={prev!} goodUp={goodUp} /><span>{priorLabel(days || 30)}</span></> : note ? <span>{note}</span> : ' '}
      </div>
      {sig && <div className="sig"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>{sig}</div>}
    </div>
  );
}

export function Card({ title, meta, children, style, right }: { title: string; meta?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div className="card" style={style}>
      <div className="ch"><h3>{title}</h3>{right || (meta ? <span className="m">{meta}</span> : null)}</div>
      {children}
    </div>
  );
}

export function Funnel({ rows, color = 'var(--red)' }: { rows: [string, number][]; color?: string }) {
  const max = rows[0]?.[1] || 1;
  return (
    <div className="funnel">
      {rows.map(([label, v], i) => {
        const w = Math.max(13, (Math.log10(v + 1) / Math.log10(max + 1)) * 100);
        return (
          <div className="fs" key={label}>
            <span>{label}</span>
            <div className="fb"><i style={{ width: `${w}%`, ...(i === rows.length - 1 ? { background: color } : {}) }} /><b>{num(v)}</b></div>
            <span className="fr">{i ? fp(pct(v, rows[i - 1][1])) : ''}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Insights({ items }: { items: Insight[] }) {
  return (
    <div className="ins">
      {items.map(i => (
        <div className="in" key={i.title}>
          <span className={`tag ${i.tag}`}>{{ win: 'Win', leak: 'Leak', watch: 'Watch' }[i.tag]}</span>
          <h4>{i.title}</h4>
          <p>{i.body}</p>
          <div className="act">{i.action}</div>
        </div>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string; opacity?: number }[] }) {
  return (
    <div className="legend">
      {items.map(i => <span key={i.label}><i style={{ background: i.color, opacity: i.opacity ?? 1 }} />{i.label}</span>)}
    </div>
  );
}

export function Seg<T extends string>({ options, value, onChange, label }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(o => <button key={o.id} className={o.id === value ? 'on' : ''} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>{o.label}</button>)}
    </div>
  );
}

export const roiClass = (r: number | null) => (r === null ? '' : r >= 2 ? 'good' : r < 1 ? 'bad' : '');

/** Secondary figures in one quiet row, under the main stats. */
export function Strip({ items, days }: { items: { label: string; value: string; cur?: number; prev?: number; goodUp?: boolean }[]; days: number }) {
  return (
    <div className="strip" aria-label="More figures">
      {items.map(i => (
        <div key={i.label}>
          <span className="sl">{i.label}</span>
          <span className="sv">{i.value}</span>
          {i.cur !== undefined && i.prev ? <Delta cur={i.cur} prev={i.prev} goodUp={i.goodUp ?? true} /> : null}
        </div>
      ))}
      <span className="sn">{priorLabel(days)}</span>
    </div>
  );
}
