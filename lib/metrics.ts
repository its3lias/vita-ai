import type { AttributionModel, Channel, ChannelId, Dataset, Day, Metrics, Rep, RepMetrics } from './types';
import { emptyRep } from './data/demo';
import { money, num, fp, pct, ratio, shortDate } from './format';

export const METRIC_KEYS: (keyof Metrics)[] = ['cost', 'top', 'mid', 'lead', 'booked', 'showed', 'closed', 'rev', 'cash', 'repLeads', 'repRev'];
export const REP_KEYS: (keyof RepMetrics)[] = ['dials', 'connects', 'conversations', 'dms', 'booked', 'showed', 'noShows', 'offers', 'closed', 'rev', 'cash', 'intro', 'core', 'premium'];

export const zero = (): Metrics => Object.fromEntries(METRIC_KEYS.map(k => [k, 0])) as unknown as Metrics;
const addM = (a: Metrics, b: Metrics) => { METRIC_KEYS.forEach(k => (a[k] += b[k] || 0)); return a; };
const addR = (a: RepMetrics, b: RepMetrics) => { REP_KEYS.forEach(k => (a[k] += b[k] || 0)); return a; };

/** Days in the window ending today. offset shifts the window back (for prior-period comparison). */
export function periodDays(ds: Dataset, n: number, offset = 0): Day[] {
  const end = ds.days.length - offset;
  return ds.days.slice(Math.max(0, end - n), end);
}

export interface Agg {
  n: number;
  total: Metrics;
  ch: Record<ChannelId, Metrics>;
  camp: Record<ChannelId, Metrics[]>;
  reps: Record<string, RepMetrics>;
  selfBooked: number;
}

export function aggregate(ds: Dataset, days: Day[]): Agg {
  const o: Agg = { n: days.length, total: zero(), ch: {} as Agg['ch'], camp: {} as Agg['camp'], reps: {}, selfBooked: 0 };
  ds.channels.forEach(c => { o.ch[c.id] = zero(); o.camp[c.id] = c.campaigns.map(zero); });
  ds.reps.forEach(r => (o.reps[r.id] = emptyRep()));
  for (const d of days) {
    for (const c of ds.channels) d.campaigns[c.id].forEach((m, i) => { addM(o.camp[c.id][i], m); addM(o.ch[c.id], m); addM(o.total, m); });
    for (const id in d.reps) if (o.reps[id]) addR(o.reps[id], d.reps[id]);
    o.selfBooked += d.selfBooked;
  }
  return o;
}

/** Fraction of each channel's credit that moves to Paid Ads under each model. */
const SHIFT: Record<Exclude<AttributionModel, 'last'>, Partial<Record<ChannelId, number>>> = {
  first: { email: 0.55, calls: 0.35, dms: 0.2 },
  linear: { email: 0.28, calls: 0.18, dms: 0.1 },
};
export function attributed(ds: Dataset, a: Agg, model: AttributionModel) {
  const r = {} as Record<ChannelId, { rev: number; cash: number; closed: number }>;
  ds.channels.forEach(c => (r[c.id] = { rev: a.ch[c.id].rev, cash: a.ch[c.id].cash, closed: a.ch[c.id].closed }));
  if (model === 'last') return r;
  const s = SHIFT[model];
  (Object.keys(s) as ChannelId[]).forEach(id => {
    (['rev', 'cash', 'closed'] as const).forEach(k => { const mv = r[id][k] * (s[id] || 0); r[id][k] -= mv; r.ads[k] += mv; });
  });
  return r;
}

/** Platform-reported vs verified numbers for one ad platform. */
export function platformStats(ds: Dataset, a: Agg, src = 'Meta') {
  const out = { verifiedLeads: 0, reportedLeads: 0, cost: 0, rev: 0, reportedRev: 0, cash: 0 };
  ds.channels.find(c => c.id === 'ads')!.campaigns.forEach((c, i) => {
    if (c.src !== src) return;
    const t = a.camp.ads[i];
    out.verifiedLeads += t.lead; out.reportedLeads += t.repLeads; out.cost += t.cost;
    out.rev += t.rev; out.reportedRev += t.repRev; out.cash += t.cash;
  });
  return out;
}

/* ---------- time series ---------- */
export function bucketSize(n: number) { return n <= 31 ? 1 : n <= 180 ? 7 : 30; }
export function bucketLabel(days: Day[], size: number) {
  if (size === 1) return shortDate(days[0].date);
  if (size === 7) return 'Wk ' + shortDate(days[0].date);
  // 30 day buckets don't line up with calendar months, so label them by the day they end
  return shortDate(days[days.length - 1].date);
}
/** Buckets are built from the newest day backwards and a leading partial bucket is dropped, so charts never dip at the end. */
export function series<T extends Record<string, (d: Day) => number>>(days: Day[], fns: T): ({ label: string } & { [K in keyof T]: number })[] {
  const size = bucketSize(days.length);
  const out: ({ label: string } & { [K in keyof T]: number })[] = [];
  const start = size === 1 ? 0 : days.length % size;
  for (let i = start; i < days.length; i += size) {
    const chunk = days.slice(i, i + size);
    const row = { label: bucketLabel(chunk, size) } as { label: string } & { [K in keyof T]: number };
    for (const k in fns) (row as Record<string, unknown>)[k] = chunk.reduce((s, d) => s + fns[k](d), 0);
    out.push(row);
  }
  return out;
}
export const dayTotal = (ds: Dataset, d: Day, k: keyof Metrics) => ds.channels.reduce((s, c) => s + d.campaigns[c.id].reduce((x, m) => x + m[k], 0), 0);
export const dayChannel = (d: Day, id: ChannelId, k: keyof Metrics) => d.campaigns[id].reduce((x, m) => x + m[k], 0);

/* ---------- reps ---------- */
export interface RepRow extends RepMetrics { key: string; label: string; days: number; weekend?: boolean }
export type GroupBy = 'day' | 'week' | 'month';

/** One rep's metrics grouped by day, week or month, newest first. */
export function repRows(days: Day[], repId: string, by: GroupBy): RepRow[] {
  const groups = new Map<string, RepRow>();
  for (const d of days) {
    const dt = new Date(d.date + 'T00:00:00');
    let key = d.date, label = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    if (by === 'week') {
      const start = new Date(dt); start.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); // Monday
      key = `${start.getFullYear()}-${start.getMonth()}-${start.getDate()}`;
      label = 'Week of ' + start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (by === 'month') {
      key = d.date.slice(0, 7);
      label = dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    let g = groups.get(key);
    if (!g) { g = { ...emptyRep(), key, label, days: 0, weekend: by === 'day' ? dt.getDay() === 0 || dt.getDay() === 6 : undefined }; groups.set(key, g); }
    addR(g, d.reps[repId] || emptyRep());
    g.days++;
  }
  return [...groups.values()].reverse();
}
export function repTotal(days: Day[], repId: string) {
  const t = emptyRep();
  days.forEach(d => addR(t, d.reps[repId] || emptyRep()));
  return t;
}

/* ---------- insights ---------- */
export interface Insight { tag: 'win' | 'leak' | 'watch'; title: string; body: string; action: string }

export function insights(ds: Dataset, cur: Agg, prev: Agg): Insight[] {
  const out: Insight[] = [];
  const paid = ds.channels.filter(c => cur.ch[c.id].cost >= cur.total.cost * 0.08 && cur.ch[c.id].cost > 0)
    .map(c => ({ c, r: ratio(cur.ch[c.id].cash, cur.ch[c.id].cost), t: cur.ch[c.id] }))
    .sort((a, b) => b.r - a.r);
  if (paid.length) {
    const b = paid[0];
    out.push({ tag: 'win', title: `${b.c.name} returns ${money(b.r * 100)} cash for every $100 spent`,
      body: `${num(b.t.closed)} closes and ${money(b.t.cash)} collected on ${money(b.t.cost)} of cost. Best cash return of any channel with real spend.`,
      action: `Shift budget toward ${b.c.name.toLowerCase()} until cost per booked call rises.` });
  }
  const L = ds.org.profile;
  const m = platformStats(ds, cur, L.platform);
  if (m.reportedLeads && m.verifiedLeads) {
    out.push({ tag: 'leak', title: `${L.platform} is over-reporting leads by ${pct(m.reportedLeads - m.verifiedLeads, m.verifiedLeads).toFixed(0)}%`,
      body: `${L.adsTool} shows ${num(m.reportedLeads)} leads at ${money(m.cost / m.reportedLeads)} each. Matched against the CRM and ${L.payments}, ${num(m.verifiedLeads)} were real leads at ${money(m.cost / m.verifiedLeads)} each.`,
      action: `Judge ${L.platform} campaigns on verified cost per lead, not the platform number.` });
  }
  const sr = pct(cur.total.showed, cur.total.booked), psr = pct(prev.total.showed, prev.total.booked);
  if (psr && cur.total.booked) {
    const up = sr >= psr;
    out.push({ tag: up ? 'win' : 'watch', title: `Show rate ${up ? 'up' : 'down'} to ${fp(sr)}`,
      body: `Was ${fp(psr)} last period. ${num(cur.total.booked - cur.total.showed)} booked calls did not show this period.`,
      action: up ? 'Keep the current pre-call sequence.' : 'Tighten confirmation texts and same-day reminders.' });
  }
  const setters = ds.reps.filter(r => r.role === 'setter').map(r => ({ r, perDay: cur.reps[r.id].booked / cur.n })).sort((a, b) => a.perDay - b.perDay);
  if (setters[0] && setters[0].perDay < setters[0].r.target) {
    const s = setters[0];
    out.push({ tag: 'watch', title: `${s.r.name} is booking ${s.perDay.toFixed(1)} calls a day`,
      body: `Target is ${s.r.target} a day. ${num(cur.reps[s.r.id].dials)} dials logged this period.`,
      action: `Open ${s.r.name.split(' ')[0]}'s daily breakdown to see where it drops off.` });
  }
  let worst: { name: string; t: Metrics; cac: number } | null = null;
  ds.channels.forEach(c => c.campaigns.forEach((cp, i) => {
    const t = cur.camp[c.id][i];
    if (t.cost < 300) return;
    const cac = t.closed ? t.cost / t.closed : Infinity;
    if (!worst || cac > worst.cac) worst = { name: cp.name, t, cac };
  }));
  if (worst) {
    const w = worst as { name: string; t: Metrics; cac: number };
    out.push({ tag: 'leak', title: `${w.name} has the highest cost per close`,
      body: w.t.closed ? `${money(w.cac)} per close on ${money(w.t.cost)} spent, ${num(w.t.closed)} ${w.t.closed === 1 ? 'close' : 'closes'} this period.` : `${money(w.t.cost)} spent with no closes in this period.`,
      action: 'Refresh the creative or cut it and move the budget.' });
  }
  return out;
}

export const channelBySlug = (ds: Dataset, slug: string): Channel | undefined => ds.channels.find(c => c.slug === slug);
export const repById = (ds: Dataset, id: string): Rep | undefined => ds.reps.find(r => r.id === id);

/* ---------- setter production sheet ---------- */
/** The activity columns of the production sheet, in sheet order. */
export const PRODUCTION_COLS = [
  { key: 'dials', label: 'Dials' },
  { key: 'dms', label: 'DMs' },
  { key: 'connects', label: 'Connects' },
  { key: 'booked', label: 'Sets' },
  { key: 'showed', label: 'Shows' },
  { key: 'closed', label: 'Closes' },
] as const;
export type ProductionKey = (typeof PRODUCTION_COLS)[number]['key'];

/**
 * Month to date pace, the way the production sheet does it: each activity's monthly
 * target is worked back from the collections goal using what that activity has
 * been worth to this rep over the last 90 days.
 */
export function setterPace(ds: Dataset, repId: string) {
  const rep = ds.reps.find(r => r.id === repId)!;
  const today = ds.days[ds.days.length - 1].date;
  const month = ds.days.filter(d => d.date.startsWith(today.slice(0, 7)));
  const done = repTotal(month, repId);
  const hist = repTotal(periodDays(ds, 90), repId);
  const t = new Date(today + 'T00:00:00');
  const daysInMonth = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  const daysLeft = daysInMonth - t.getDate();
  const goal = rep.cashGoal || 0;
  const collectRate = hist.rev ? hist.cash / hist.rev : 1;
  const salesGoal = goal / collectRate;
  const cols = PRODUCTION_COLS.map(c => {
    const worth = hist[c.key] ? hist.cash / hist[c.key] : 0; // cash per unit of this activity
    const target = worth ? Math.ceil(goal / worth) : 0;
    const remaining = done[c.key] >= target * 0.98 ? 0 : target - done[c.key];
    return { ...c, done: done[c.key], worth, target, remaining, perDay: daysLeft ? remaining / daysLeft : remaining };
  });
  const cashLeft = done.cash >= goal * 0.98 ? 0 : goal - done.cash;
  const salesLeft = done.rev >= salesGoal * 0.98 ? 0 : salesGoal - done.rev;
  return {
    monthLabel: t.toLocaleDateString('en-US', { month: 'long' }),
    daysLeft, daysInMonth, dayOfMonth: t.getDate(), goal, salesGoal, collectRate,
    done, cols,
    cash: { done: done.cash, target: goal, remaining: cashLeft, perDay: daysLeft ? cashLeft / daysLeft : cashLeft },
    sales: { done: done.rev, target: salesGoal, remaining: salesLeft, perDay: daysLeft ? salesLeft / daysLeft : salesLeft },
    /** Share of the goal collected vs share of the month gone */
    pace: goal ? done.cash / goal / (t.getDate() / daysInMonth) : 0,
  };
}

/* ---------- appointment set log ---------- */
export type SetStatus = 'Closed' | 'Follow up' | 'Decline' | 'Not qualified' | 'No show' | 'Rescheduled';
export interface SetRow { id: string; setDate: string; callDate: string; prospect: string; closer: string; status: SetStatus; product: string; contract: number; collected: number }

const FIRST = ['Jordan', 'Kayla', 'Chris', 'Priya', 'Mateo', 'Hannah', 'Devon', 'Sam', 'Alexis', 'Marco', 'Tasha', 'Ben', 'Lena', 'Omar', 'Rachel', 'Tyrese', 'Megan', 'Luis', 'Grace', 'Andre', 'Nina', 'Cole', 'Jasmine', 'Ryan', 'Erin', 'Victor', 'Aisha', 'Drew', 'Sofia', 'Kyle'];
const LAST = 'ABCDEFGHJKLMNPRSTVW';

/** Small deterministic hash so the same set always gets the same name and outcome. */
function seeded(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}

/**
 * One row per appointment set, newest first. Built from the day totals so every
 * count on the page matches: closed rows = closes, no-show rows = no-shows.
 */
export function setLog(ds: Dataset, days: Day[], repId: string): SetRow[] {
  const closers = ds.reps.filter(r => r.role === 'closer');
  const collect = ds.org.revenue ? ds.org.cash / ds.org.revenue : 1;
  const out: SetRow[] = [];
  const last = days[days.length - 1]?.date;
  for (const d of [...days].reverse()) {
    const x = d.reps[repId];
    if (!x || !x.booked) continue;
    const rnd = seeded(d.date + repId);
    // Contract values for the day's closes, from the units by tier
    const [o1, o2, o3] = ds.org.profile.offers;
    const premiumTotal = Math.max(0, x.rev - x.intro * o1.value - x.core * o2.value);
    const premiumEach = x.premium ? premiumTotal / x.premium : 0;
    const deals = [...Array(x.premium).fill([o3.name, premiumEach]), ...Array(x.core).fill([o2.name, o2.value]), ...Array(x.intro).fill([o1.name, o1.value])] as [string, number][];
    const statuses: SetStatus[] = [];
    for (let i = 0; i < x.closed; i++) statuses.push('Closed');
    for (let i = 0; i < x.showed - x.closed; i++) { const r = rnd(); statuses.push(r < 0.5 ? 'Follow up' : r < 0.8 ? 'Decline' : 'Not qualified'); }
    for (let i = 0; i < x.noShows; i++) statuses.push(rnd() < 0.65 ? 'No show' : 'Rescheduled');
    statuses.forEach((status, i) => {
      // Sets land on the day they were booked (matching the daily table); the call is 0 to 2 days later, never after today.
      const untilToday = Math.round((parseDayLocal(last).getTime() - parseDayLocal(d.date).getTime()) / 864e5);
      const call = parseDayLocal(d.date); call.setDate(call.getDate() + Math.min(Math.floor(rnd() * 3), untilToday));
      const deal = status === 'Closed' ? deals[i] : undefined;
      out.push({
        id: `${d.date}-${repId}-${i}`,
        setDate: d.date, callDate: isoLocal(call),
        prospect: `${FIRST[Math.floor(rnd() * FIRST.length)]} ${LAST[Math.floor(rnd() * LAST.length)]}.`,
        closer: closers[Math.min(closers.length - 1, Math.floor(rnd() * closers.length))]?.name || '',
        status,
        product: deal ? deal[0] : '',
        contract: deal ? Math.round(deal[1]) : 0,
        collected: deal ? Math.round((deal[1] * collect) / 10) * 10 : 0,
      });
    });
  }
  return out;
}
const parseDayLocal = (iso: string) => { const [y, m, dd] = iso.split('-').map(Number); return new Date(y, m - 1, dd); };
const isoLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
