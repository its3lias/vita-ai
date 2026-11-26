/**
 * Seeded demo dataset. Deterministic for a given day and settings, so a demo
 * looks the same every time it is opened.
 *
 * How it stays believable:
 * - Every count is an expected value with mild seeded noise, turned into whole
 *   numbers with error diffusion. Totals are smooth and each stage is derived
 *   from the stage above it, so closes never exceed calls taken, conversations
 *   never exceed connects, and so on.
 * - Booked calls are split into cells (who set it x whose calendar), so setter,
 *   closer, campaign and channel totals all add up to the same thing.
 * - Cash is collected up front plus two installments (+30 and +60 days),
 *   credited back to the same campaign and reps.
 * - Volume is calibrated so the last 30 days hit the contracted revenue and
 *   cash collected typed into the demo settings panel.
 */
import type { Channel, ChannelId, Dataset, Day, DemoSettings, Metrics, RepMetrics } from '../types';
import { profileFor, type Profile } from './profiles';

const DAYS = 730; // two years, so a 365-day range still has a prior period to compare against
const WARMUP = 75; // simulated and dropped, so installments are already flowing on day one
const OFFER_RATE = 0.84; // share of calls taken where an offer is made

export const DEFAULT_SETTINGS: DemoSettings = { demo: 'online', ...profileFor('online').defaults };
export const defaultsFor = (demo: DemoSettings['demo']): DemoSettings => ({ demo, ...profileFor(demo).defaults });

export function cleanSettings(s: Partial<DemoSettings> | null | undefined): DemoSettings {
  const demo = s?.demo === 'smb' ? 'smb' : 'online';
  const P = profileFor(demo);
  const d = P.defaults;
  const n = (v: unknown, fb: number) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : fb);
  const revenue = Math.min(P.meta.revenueMax, Math.max(P.meta.revenueMin, Math.round(n(s?.revenue, d.revenue))));
  const cash = Math.min(revenue, Math.max(Math.round(revenue * 0.4), Math.round(n(s?.cash, d.cash))));
  const str = (v: unknown, fb: string) => (typeof v === 'string' ? v.trim().slice(0, 60) : '') || fb;
  return {
    demo,
    name: str(s?.name, d.name),
    niche: str(s?.niche, d.niche),
    revenue,
    cash,
    cloneName: str(s?.cloneName, d.cloneName),
    cloneRole: str(s?.cloneRole, d.cloneRole),
  };
}

/* ---------- seeded randomness ---------- */
function makeRng(seed: number) {
  let s = seed | 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { rnd };
}

const emptyMetrics = (): Metrics => ({ cost: 0, top: 0, mid: 0, lead: 0, booked: 0, showed: 0, closed: 0, rev: 0, cash: 0, repLeads: 0, repRev: 0 });
export const emptyRep = (): RepMetrics => ({ dials: 0, connects: 0, conversations: 0, dms: 0, booked: 0, showed: 0, noShows: 0, offers: 0, closed: 0, rev: 0, cash: 0, intro: 0, core: 0, premium: 0 });

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** How deals get paid, chosen so steady-state cash / contracted revenue lands on `ratio`. */
function cashPlan(ratio: number) {
  const r = Math.min(1, Math.max(0.3, ratio));
  let pif: number, up = 0.3, later: number; // later = share of the remaining balance actually collected
  if (r >= 0.92) { later = 0.886; pif = (r - 0.92) / 0.08; }
  else {
    pif = 0.2;
    const c = (r - 0.2) / 0.8;
    if (c >= up) later = (c - up) / (1 - up); else { up = Math.max(0, c); later = 0; }
  }
  const now = pif + (1 - pif) * up;
  const each = ((1 - pif) * (1 - up) * later) / 2;
  return { now, each };
}

interface Pending { ch: number; ci: number; s: number; j: number; amt: number }

/** One full simulation at a given volume scale and cash ratio. */
function simulate(P: Profile, today: Date, seed: number, scale: number, ratio: number) {
  const { rnd } = makeRng(seed);
  const SIM = P.sim;
  const SETTER_IDS = P.reps.filter(r => r.role === 'setter').map(r => r.id);
  const CLOSER_IDS = P.reps.filter(r => r.role === 'closer').map(r => r.id);
  const S = SETTER_IDS.length, J = CLOSER_IDS.length;
  const tierOf = (v: number) => (v <= P.tierMax[0] ? 'intro' : v <= P.tierMax[1] ? 'core' : 'premium') as 'intro' | 'core' | 'premium';
  const DEAL_MIX = P.dealMix;
  // Deal sizes cycle through a shuffled mix, so revenue tracks the number of closes instead of jumping around.
  const mix = DEAL_MIX.slice();
  for (let i = mix.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [mix[i], mix[j]] = [mix[j], mix[i]]; }
  let dealN = 0;
  const deal = () => mix[dealN++ % mix.length];
  const plan = cashPlan(ratio);
  const toolScale = Math.sqrt(scale);

  // Error diffusion: each stream carries its fractional remainder forward.
  // Streams are numbered slots (128 per campaign) to keep the loop fast.
  // Show, offer and close streams are shared across campaigns per (setter, closer) pair: fewer
  // independent rounding streams means monthly totals land right on target.
  const SHARED = SIM.reduce((s, ch) => s + ch.campaigns.length, 0) * 128;
  const acc = new Float64Array(SHARED + (S + 1) * J * 3 + 8).fill(NaN);
  // Slot layout inside a campaign
  const O = { top: 0, mid: 1, lead: 2, b: 3, self: 4, rl: 5, src: 8, dial: 24, con: 40, conv: 56, bs: 72, cl: 88, msg: 112 };
  const take = (key: number, x: number) => {
    const prev = acc[key];
    const a = (prev === prev ? prev : rnd() * 0.98) + Math.max(0, x);
    const n = Math.floor(a);
    acc[key] = a - n;
    return n;
  };
  // Splits n whole items by shares without favoring whoever comes first (vector error diffusion).
  const split = (key: number, n: number, shares: number[]) => {
    const raw = shares.map((sh, i) => { const p = acc[key + i]; return (p === p ? p : 0) + n * sh; });
    const out = raw.map(v => Math.max(0, Math.floor(v)));
    let left = n - out.reduce((a, b) => a + b, 0);
    while (left < 0) { const i = out.indexOf(Math.max(...out)); out[i]--; left++; }
    const order = raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]);
    for (let x = 0; left > 0; x = (x + 1) % order.length) { out[order[x][1]]++; left--; }
    raw.forEach((v, i) => (acc[key + i] = v - out[i]));
    return out;
  };

  const base = new Date(today); base.setHours(0, 0, 0, 0);
  const total = DAYS + WARMUP;
  const pending: Pending[][] = Array.from({ length: total + 70 }, () => []);
  const days: Day[] = [];

  for (let k = 0; k < total; k++) {
    const date = new Date(base); date.setDate(date.getDate() - (total - 1 - k));
    const wkend = date.getDay() === 0 || date.getDay() === 6;
    const trend = 0.88 + (k / total) * 0.24; // steady growth, about 25% a year
    const reps: Record<string, RepMetrics> = {};
    P.reps.forEach(r => (reps[r.id] = emptyRep()));
    let selfBooked = 0;
    const campaigns = {} as Record<ChannelId, Metrics[]>;

    let slot = 0;
    SIM.forEach((ch, chi) => {
      campaigns[ch.id] = ch.campaigns.map((c, ci) => {
        const K = 128 * slot++;
        const wm = wkend ? ch.weekend : 1;
        const m = wm * trend * (0.88 + rnd() * 0.24);
        const out = emptyMetrics();
        out.cost = ch.id === 'ads' ? c.cost * scale * m
          : ch.id === 'calls' ? c.cost * scale * wm
          : c.cost * toolScale * wm;

        // Who set the call (0..S-1 setters, S = booked itself) -> count of booked calls
        let bySource: number[];
        if (ch.id === 'calls') {
          const dials = split(K + O.dial, take(K + O.top, (c.top || 0) * scale * m), P.dialShare);
          bySource = Array(S + 1).fill(0);
          SETTER_IDS.forEach((id, s) => {
            const con = take(K + O.con + s, dials[s] * c.p1 * P.connectSkill[s]);
            const conv = take(K + O.conv + s, con * c.p2);
            const r = reps[id];
            r.dials += dials[s]; r.connects += con; r.conversations += conv;
            out.top += dials[s]; out.mid += con; out.lead += conv;
            bySource[s] = take(K + O.bs + s, conv * c.pB);
          });
        } else {
          out.top = c.cpm ? Math.round((out.cost / c.cpm) * 1000) : take(K + O.top, (c.top || 0) * scale * m);
          out.mid = take(K + O.mid, out.top * c.p1);
          out.lead = take(K + O.lead, out.mid * c.p2);
          const booked = take(K + O.b, out.lead * c.pB);
          const self = ch.selfBook ? take(K + O.self, booked * ch.selfBook) : 0;
          bySource = [...split(K + O.src, booked - self, P.bookShare), self];
          if (ch.id === P.msgChannel) split(K + O.msg, out.top, P.msgShare).forEach((n, s) => (reps[SETTER_IDS[s]].dms += n));
        }

        bySource.forEach((b, s) => {
          if (s < S) reps[SETTER_IDS[s]].booked += b; else selfBooked += b;
          out.booked += b;
          split(K + O.cl + s * J, b, P.closerShare).forEach((bj, j) => {
            const cell = SHARED + (s * J + j) * 3;
            const closer = reps[CLOSER_IDS[j]];
            const setter = s < S ? reps[SETTER_IDS[s]] : null;
            const shows = take(cell, bj * c.pS);
            const offers = take(cell + 1, shows * OFFER_RATE);
            const closes = take(cell + 2, offers * Math.min(0.97, (c.pC * P.closerSkill[j]) / OFFER_RATE));
            closer.booked += bj; closer.showed += shows; closer.noShows += bj - shows; closer.offers += offers; closer.closed += closes;
            if (setter) { setter.showed += shows; setter.noShows += bj - shows; setter.offers += offers; setter.closed += closes; }
            out.showed += shows; out.closed += closes;
            for (let n = 0; n < closes; n++) {
              const v = deal();
              out.rev += v; closer.rev += v; if (setter) setter.rev += v;
              const tier = tierOf(v); closer[tier]++; if (setter) setter[tier]++;
              const now = Math.round(v * plan.now), each = Math.round(v * plan.each);
              out.cash += now; closer.cash += now; if (setter) setter.cash += now;
              if (each > 0) {
                pending[k + 30].push({ ch: chi, ci, s, j, amt: each });
                pending[k + 60].push({ ch: chi, ci, s, j, amt: each });
              }
            }
          });
        });

        // Ad platforms claim more than really happened: duplicates, junk form fills, view-through credit.
        const paid = P.paidSrcs.includes(c.src);
        const extra = take(K + O.rl, out.lead * (0.36 + rnd() * 0.06));
        out.repLeads = paid ? out.lead + Math.min(Math.ceil(out.lead * 0.45), Math.max(Math.floor(out.lead * 0.3), extra)) : out.lead;
        out.repRev = paid ? Math.round(out.rev * (1.5 + rnd() * 0.2)) : out.rev;
        return out;
      });
    });

    // Installments from earlier deals land today
    for (const p of pending[k]) {
      campaigns[SIM[p.ch].id][p.ci].cash += p.amt;
      reps[CLOSER_IDS[p.j]].cash += p.amt;
      if (p.s < S) reps[SETTER_IDS[p.s]].cash += p.amt;
    }

    if (k >= WARMUP) days.push({ date: iso(date), campaigns, reps, selfBooked });
  }
  return days;
}

const sumDays = (days: Day[], f: (m: Metrics) => number) =>
  days.reduce((s, d) => s + (Object.keys(d.campaigns) as ChannelId[]).reduce((x, id) => x + d.campaigns[id].reduce((y, m) => y + f(m), 0), 0), 0);
const repSum = (days: Day[], id: string, k: keyof RepMetrics) => days.reduce((s, d) => s + d.reps[id][k], 0);

/** The things the demo story depends on, checked on the generated data. */
function storyMisses(P: Profile, days: Day[]) {
  let miss = 0;
  const setters = P.reps.filter(r => r.role === 'setter').map(r => r.id);
  const closers = P.reps.filter(r => r.role === 'closer').map(r => r.id);
  const behind = setters[setters.length - 1], others = setters.slice(0, -1);
  const [best, ...rest] = closers;
  const last = days[days.length - 1];
  if (sumDays([last], m => m.closed) < 1 || sumDays([last], m => m.cash) <= 0) miss++;
  // Today tells the same story: the behind setter books less than every other setter
  if (others.some(id => last.reps[behind].booked >= last.reps[id].booked) || last.reps[behind].booked > 1) miss++;
  // The platform gap reads 30 to 45% even on the Day and Week views
  for (const w of [[last], days.slice(-7)]) {
    let v = 0, r = 0;
    w.forEach(d => P.sim[0].campaigns.forEach((c, i) => { if (c.src === P.meta.platform) { v += d.campaigns.ads[i].lead; r += d.campaigns.ads[i].repLeads; } }));
    if (v && (r / v < 1.3 || r / v > 1.45)) miss++;
  }
  for (const n of [7, 30, 90, 180, 365]) {
    const w = days.slice(-n);
    const rate = (id: string) => repSum(w, id, 'closed') / Math.max(1, repSum(w, id, 'showed'));
    if (rest.some(id => repSum(w, best, 'cash') <= repSum(w, id, 'cash') * 1.1)) miss++;
    if (rest.some(id => rate(best) <= rate(id) * 1.2)) miss++;
    // The paid channel is the biggest revenue channel, so the platform story matters
    if (n >= 30) {
      const byCh = P.sim.map(ch => w.reduce((s, d) => s + d.campaigns[ch.id].reduce((x, m) => x + m.rev, 0), 0));
      if (byCh[0] < Math.max(...byCh.slice(1)) * 1.15) miss++;
    }
    if (others.some(id => repSum(w, behind, 'booked') >= repSum(w, id, 'booked') * 0.6)) miss++;
  }
  return miss;
}

/** What the calibration settled on, so a browser can skip straight to it next time. */
export interface Calibration { scale: number; ratio: number; seed: number }

export function buildDemoDataset(input?: Partial<DemoSettings>, today = new Date(), baseSeed = 20261125, onCalibrated?: (c: Calibration) => void, known?: Calibration | null): Dataset {
  const set = cleanSettings(input);
  const P = profileFor(set.demo);
  const SETTER_IDS = P.reps.filter(r => r.role === 'setter').map(r => r.id);
  const CLOSER_IDS = P.reps.filter(r => r.role === 'closer').map(r => r.id);
  const targetRatio = set.cash / set.revenue;
  let days: Day[] = [];
  let scale = 0.75, ratio = targetRatio;

  // Calibrate volume to contracted revenue and the payment mix to cash collected,
  // then try a few seeds until the story (top closer, setter behind, a close today) holds.
  const measure = (d: Day[]) => { const w = d.slice(-30); return { rev: sumDays(w, m => m.rev), cash: sumDays(w, m => m.cash) }; };
  if (known) days = simulate(P, today, known.seed, known.scale, known.ratio);
  else {
  for (let pass = 0; pass < 3; pass++) {
    days = simulate(P, today, baseSeed, scale, ratio);
    const { rev, cash } = measure(days);
    if (rev > 0) scale *= set.revenue / rev;
    if (rev > 0 && cash > 0) ratio *= targetRatio / (cash / rev);
  }
  let best: { days: Day[]; score: number; seed: number } | null = null;
  for (let attempt = 0; attempt < 25; attempt++) {
    const seed = baseSeed + attempt * 7919;
    const d = simulate(P, today, seed, scale, ratio);
    const { rev, cash } = measure(d);
    const err = Math.abs(rev / set.revenue - 1) + Math.abs(cash / set.cash - 1);
    const score = err + storyMisses(P, d);
    if (!best || score < best.score) best = { days: d, score, seed };
    if (score < 0.2) break;
  }
  days = best!.days;
  onCalibrated?.({ scale, ratio, seed: best!.seed });
  }

  // Targets follow the volume: the strong setters sit at or above target, the last one well below.
  const last90 = days.slice(-90);
  const perDay = SETTER_IDS.map(id => repSum(last90, id, 'booked') / last90.length);
  const setterTarget = Math.max(0.5, Math.floor(Math.min(...perDay.slice(0, -1)) * 0.97 * 2) / 2);
  const closerTarget = Math.max(1, Math.round(CLOSER_IDS.reduce((s, id) => s + repSum(last90, id, 'closed'), 0) / CLOSER_IDS.length / (90 / 7)));
  // Monthly collections goal per setter, like the production sheet: a little above the team's average month.
  const avgSetterCash = SETTER_IDS.reduce((s, id) => s + repSum(last90, id, 'cash'), 0) / SETTER_IDS.length / 3;
  const cashGoal = Math.max(1000, Math.floor((avgSetterCash * 1.05) / 1000) * 1000);
  const reps = P.reps.map(r => ({ ...r, target: r.role === 'setter' ? setterTarget : closerTarget, ...(r.role === 'setter' ? { cashGoal } : {}) }));

  const { rnd } = makeRng(baseSeed);
  const channels: Channel[] = P.sim.map(({ weekend, selfBook, campaigns, ...rest }) => ({
    ...rest,
    campaigns: campaigns.map(({ id, name, src }) => ({ id, name, src })),
  }));
  const vol = set.revenue / P.defaults.revenue;

  return {
    org: { name: set.name, niche: set.niche, revenue: set.revenue, cash: set.cash, profile: { ...P.meta, clone: { name: set.cloneName, role: set.cloneRole, first: set.cloneName.split(' ')[0] } } },
    channels,
    reps,
    days,
    connectors: P.connectors.map(c => ({ ...c, records: Math.round(c.records * Math.max(0.3, vol)), lastSyncSecondsAgo: c.connected ? Math.floor(rnd() * 240) + 20 : null })),
  };
}
