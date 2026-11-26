/**
 * The CRM. Deals are built from the same appointment sets the rest of the demo
 * uses (lib/metrics.ts setLog), so the pipeline, the rep pages and the
 * dashboard all agree. Edits (stage moves, notes, new contacts) are saved in
 * the browser on top of the seeded data.
 */
import type { ChannelId, Dataset, DemoId } from './types';
import { periodDays, setLog, type SetRow } from './metrics';
import { money, shortDate } from './format';

export type StageId = 'lead' | 'booked' | 'held' | 'proposal' | 'won' | 'lost';
export interface Stage { id: StageId; label: string; open: boolean }

const STAGES: Record<DemoId, Stage[]> = {
  online: [
    { id: 'lead', label: 'New lead', open: true },
    { id: 'booked', label: 'Call booked', open: true },
    { id: 'held', label: 'Call held', open: true },
    { id: 'proposal', label: 'Follow up', open: true },
    { id: 'won', label: 'Won', open: false },
    { id: 'lost', label: 'Lost', open: false },
  ],
  smb: [
    { id: 'lead', label: 'New lead', open: true },
    { id: 'booked', label: 'Meeting set', open: true },
    { id: 'held', label: 'Discovery done', open: true },
    { id: 'proposal', label: 'Proposal sent', open: true },
    { id: 'won', label: 'Closed won', open: false },
    { id: 'lost', label: 'Closed lost', open: false },
  ],
};
export const stagesFor = (ds: Dataset) => STAGES[ds.org.profile.id];

export type ActivityKind = 'created' | 'set' | 'call' | 'noshow' | 'email' | 'proposal' | 'payment' | 'note' | 'stage' | 'lost';
export interface Activity { id: string; date: string; kind: ActivityKind; text: string; who: string }

export interface Deal {
  id: string;
  name: string;
  company: string;
  title: string;
  email: string;
  phone: string;
  source: string;
  channel: ChannelId | '';
  owner: string; // setter
  closer: string;
  value: number;
  product: string;
  stage: StageId;
  created: string;
  stageSince: string;
  lostReason?: string;
  activities: Activity[];
  /** Added by the presenter during the demo */
  custom?: boolean;
}

const FIRST = ['Jordan', 'Kayla', 'Chris', 'Priya', 'Mateo', 'Hannah', 'Devon', 'Sam', 'Alexis', 'Marco', 'Tasha', 'Ben', 'Lena', 'Omar', 'Felix', 'Tyrese', 'Megan', 'Luis', 'Grace', 'Andre', 'Nina', 'Cole', 'Jasmine', 'Ryan', 'Erin', 'Victor', 'Aisha', 'Drew', 'Sofia', 'Kyle', 'Paige', 'Isaac', 'Monica', 'Trevor', 'Bianca', 'Wes'];
const LAST = ['Mills', 'Carter', 'Reyes', 'Shah', 'Lopez', 'Kim', 'Walsh', 'Ortega', 'Bennett', 'Price', 'Holland', 'Fischer', 'Grant', 'Novak', 'Ellis', 'Hayes', 'Diaz', 'Burke', 'Moreno', 'Sutton', 'Parks', 'Vance', 'Quinn', 'Rowe'];
const COMPANIES = ['Harbor Logistics', 'Summit Dental Group', 'Brightline Clinics', 'Keystone Property', 'Northfield Foods', 'Atlas Field Services', 'Crescent Health', 'Pinewood Senior Living', 'Meridian Freight', 'Clearwater Labs', 'Granite Builders', 'Bluepeak Retail', 'Evergreen Vet Partners', 'Ironwood Manufacturing', 'Lakeside Hospitality', 'Cobalt Staffing', 'Redwood Fitness Clubs', 'Silverline Insurance', 'Oakridge Schools', 'Westbay Auto Group'];
const TITLES_SMB = ['COO', 'VP Operations', 'Director of Operations', 'Head of People', 'CFO', 'Operations Manager', 'Founder and CEO'];
const LOST_ONLINE = ['Price', 'Timing', 'Needs to talk to spouse', 'Went with another coach', 'Not a fit'];
const LOST_SMB = ['Budget next fiscal year', 'Incumbent vendor', 'Stalled in security review', 'No decision maker', 'Not a fit'];

function seeded(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];
const parse = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: string, n: number) => { const x = parse(d); x.setDate(x.getDate() + n); return iso(x); };
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);

/** Builds the seeded pipeline: every set from the last 60 days plus fresh leads from the last two days. */
export function seedDeals(ds: Dataset): Deal[] {
  const P = ds.org.profile;
  const smb = P.id === 'smb';
  const today = ds.days[ds.days.length - 1].date;
  const win = periodDays(ds, 60);
  const setters = ds.reps.filter(r => r.role === 'setter');
  const avgDeal = P.offers[1].value;
  const deals: Deal[] = [];
  const person = (key: string) => {
    const r = seeded(key);
    const first = pick(r, FIRST), last = pick(r, LAST);
    const company = smb ? pick(r, COMPANIES) : '';
    const domain = smb ? company.toLowerCase().split(' ')[0].replace(/[^a-z]/g, '') + '.com' : 'gmail.com';
    return {
      name: `${first} ${last}`, company, title: smb ? pick(r, TITLES_SMB) : '',
      // Masked in the demo so no real address or number ever shows
      email: `${first.toLowerCase()}.${last[0].toLowerCase()}••••@${domain}`,
      phone: `(${200 + Math.floor(r() * 700)}) 555-01${String(Math.floor(r() * 100)).padStart(2, '0')}`,
      r,
    };
  };
  // Which channel a set came from, weighted by that day's booked calls per channel
  const channelOn = (date: string, r: () => number): { id: ChannelId; name: string; campaign: string } => {
    const d = win.find(x => x.date === date) || win[win.length - 1];
    const weights = ds.channels.map(c => d.campaigns[c.id].reduce((s, m) => s + m.booked, 0) + 0.01);
    let x = r() * weights.reduce((a, b) => a + b, 0);
    let ci = 0;
    for (; ci < weights.length - 1; ci++) { x -= weights[ci]; if (x <= 0) break; }
    const c = ds.channels[ci];
    return { id: c.id, name: c.name, campaign: pick(r, c.campaigns).name };
  };

  // Calls people booked themselves (from ads and email funnels) have no setter. Their numbers are
  // exactly the closers' totals minus the setters' totals for each day, so the CRM matches the dashboards.
  const closers = ds.reps.filter(r => r.role === 'closer');
  const KEYS = ['booked', 'showed', 'noShows', 'offers', 'closed', 'rev', 'cash', 'intro', 'core', 'premium'] as const;
  const selfDays = win.map(d => {
    const m = { ...d.reps[closers[0].id] };
    for (const k of KEYS) m[k] = closers.reduce((a, r) => a + d.reps[r.id][k], 0) - setters.reduce((a, r) => a + d.reps[r.id][k], 0);
    return { ...d, reps: { ...d.reps, __self: m } };
  });
  const owners = [...setters.map(s => ({ id: s.id, name: s.name, days: win })), { id: '__self', name: 'Self-booked', days: selfDays }];

  for (const s of owners) {
    const rows: SetRow[] = setLog(ds, s.days, s.id);
    for (let row of rows) {
      const p = person(row.id);
      const r = p.r;
      const ch = channelOn(row.setDate, r);
      // The dashboards count a close on the day it was booked, so won deals close on that day too
      if (row.status === 'Closed') row = { ...row, callDate: row.setDate };
      const age = daysBetween(row.callDate, today);
      let stage: StageId, lostReason: string | undefined;
      switch (row.status) {
        case 'Closed': stage = 'won'; break;
        case 'Follow up': stage = age > 21 ? 'lost' : r() < 0.5 ? 'held' : 'proposal'; if (stage === 'lost') lostReason = 'Went quiet after follow up'; break;
        case 'Rescheduled': stage = age > 10 ? 'lost' : 'booked'; if (stage === 'lost') lostReason = 'Never rebooked'; break;
        case 'No show': stage = age > 5 ? 'lost' : 'booked'; if (stage === 'lost') lostReason = 'No show'; break;
        case 'Not qualified': stage = 'lost'; lostReason = 'Not a fit'; break;
        default: stage = 'lost'; lostReason = pick(r, smb ? LOST_SMB : LOST_ONLINE);
      }
      // Calls booked today or yesterday that have not happened yet stay in "booked"
      if (stage === 'won' || stage === 'lost') { /* settled */ } else if (row.callDate === today && r() < 0.5) stage = 'booked';
      const value = row.contract || Math.round((avgDeal * (0.8 + r() * 0.5)) / 100) * 100;
      const created = addDays(row.setDate, -Math.floor(r() * 4));
      const acts: Activity[] = [
        { id: 'a0', date: created, kind: 'created', text: `Came in from ${ch.name}, ${ch.campaign}`, who: 'Vita' },
        { id: 'a1', date: row.setDate, kind: 'set', text: s.id === '__self' ? `Booked a ${smb ? 'meeting' : 'call'} online for ${row.callDate === row.setDate ? 'the same day' : shortDate(row.callDate)}` : `${smb ? 'Meeting' : 'Call'} set for ${row.callDate === row.setDate ? 'the same day' : shortDate(row.callDate)}`, who: s.id === '__self' ? 'Calendar' : s.name },
      ];
      const showed = !['No show', 'Rescheduled'].includes(row.status);
      if (row.status === 'No show' || row.status === 'Rescheduled') acts.push({ id: 'a2', date: row.callDate, kind: 'noshow', text: row.status === 'Rescheduled' ? 'Asked to reschedule' : 'Did not show. Rebook text sent automatically', who: row.closer });
      if (showed) acts.push({ id: 'a2', date: row.callDate, kind: 'call', text: `${smb ? 'Discovery' : 'Sales'} call held, ${Math.round(28 + r() * 30)} minutes. Recording and transcript attached`, who: row.closer });
      if (stage === 'proposal') acts.push({ id: 'a3', date: addDays(row.callDate, 1), kind: smb ? 'proposal' : 'email', text: smb ? `Proposal sent: ${row.product || P.offers[1].name}, ${money(value)}` : 'Sent the payment plan and a client win video', who: row.closer });
      if (stage === 'won') acts.push({ id: 'a4', date: row.callDate, kind: 'payment', text: `${row.product} closed for ${money(value)}. ${money(row.collected)} collected so far`, who: row.closer });
      if (stage === 'lost') acts.push({ id: 'a5', date: addDays(row.callDate, showed ? 2 : 0), kind: 'lost', text: `Marked lost: ${lostReason}`, who: row.closer });
      const stageSince = acts[acts.length - 1].date > today ? today : acts[acts.length - 1].date;
      deals.push({
        id: row.id, name: p.name, company: p.company, title: p.title, email: p.email, phone: p.phone,
        source: ch.name, channel: ch.id, owner: s.name, closer: row.closer, value, product: row.product || '',
        stage, created, stageSince, lostReason, activities: acts.filter(a => a.date <= today),
      });
    }
  }

  // Fresh leads from the last two days that nobody has booked yet
  const recent = win.slice(-2);
  const leads = recent.reduce((s, d) => s + ds.channels.reduce((x, c) => x + d.campaigns[c.id].reduce((y, m) => y + m.lead, 0), 0), 0);
  const fresh = Math.min(smb ? 18 : 24, Math.round(leads * 0.25));
  for (let i = 0; i < fresh; i++) {
    const id = `lead-${today}-${i}`;
    const p = person(id);
    const r = p.r;
    const date = recent[Math.min(recent.length - 1, Math.floor(r() * recent.length))].date;
    const ch = channelOn(date, r);
    const owner = setters[Math.min(setters.length - 1, Math.floor(r() * setters.length))].name;
    deals.push({
      id, name: p.name, company: p.company, title: p.title, email: p.email, phone: p.phone, source: ch.name, channel: ch.id,
      owner, closer: '', value: Math.round((avgDeal * (0.8 + r() * 0.5)) / 100) * 100, product: '', stage: 'lead', created: date, stageSince: date,
      activities: [{ id: 'a0', date, kind: 'created', text: `Came in from ${ch.name}, ${ch.campaign}. Assigned to ${owner}`, who: 'Vita' }],
    });
  }
  return deals;
}

/* ---------- browser edits on top of the seed ---------- */
export type MsgChannel = 'sms' | 'email' | 'call' | 'dm';
export interface Msg { id: string; dir: 'in' | 'out'; channel: MsgChannel; text: string; date: string; time: string; by: string; subject?: string; duration?: number }
export interface Booking { date: string; time: string; closer: string }
export type Autonomy = 'suggest' | 'approval' | 'auto';
export interface CrmEdits {
  stages: Record<string, { stage: StageId; date: string; reason?: string }>;
  notes: Record<string, Activity[]>;
  added: Deal[];
  /** Deal owner changes (for example re-routed by the Lead Scorer) */
  owners: Record<string, string>;
  /** Messages sent or received during the demo, per deal */
  messages: Record<string, Msg[]>;
  /** Approval decisions on agent proposals */
  approvals: Record<string, 'approved' | 'declined'>;
  /** What each decision was about, kept as it read when decided */
  approvalTitles: Record<string, string>;
  autonomy: Record<string, Autonomy>;
  bookings: Record<string, Booking>;
}
export const emptyEdits = (): CrmEdits => ({ stages: {}, notes: {}, added: [], owners: {}, messages: {}, approvals: {}, approvalTitles: {}, autonomy: {}, bookings: {} });
const key = (ds: Dataset) => `vita.crm.${ds.org.profile.id}.${ds.org.name}`;
export function loadEdits(ds: Dataset): CrmEdits {
  try { const v = JSON.parse(localStorage.getItem(key(ds)) || 'null'); if (v && v.stages && v.notes && v.added) return { ...emptyEdits(), ...v }; } catch { /* no storage */ }
  return emptyEdits();
}
export function saveEdits(ds: Dataset, e: CrmEdits) { try { localStorage.setItem(key(ds), JSON.stringify(e)); } catch { /* no storage */ } }
export function clearEdits(ds: Dataset) { try { localStorage.removeItem(key(ds)); } catch { /* no storage */ } }

export function applyEdits(ds: Dataset, seed: Deal[], e: CrmEdits): Deal[] {
  const stages = stagesFor(ds);
  return [...e.added, ...seed].map(d => {
    const s = e.stages[d.id], notes = e.notes[d.id] || [], owner = e.owners[d.id];
    if (!s && !notes.length && !owner) return d;
    const acts = [...d.activities];
    if (s) acts.push({ id: 'stage-' + s.date, date: s.date, kind: s.stage === 'lost' ? 'lost' : 'stage', text: `Moved to ${stages.find(x => x.id === s.stage)?.label}${s.reason ? `: ${s.reason}` : ''}`, who: 'You' });
    return { ...d, owner: owner || d.owner, stage: s ? s.stage : d.stage, stageSince: s ? s.date : d.stageSince, lostReason: s?.reason || d.lostReason, activities: [...acts, ...notes] };
  });
}

/** A short rule-based read on the deal and the next best step. */
export function dealSummary(ds: Dataset, d: Deal) {
  const today = ds.days[ds.days.length - 1].date;
  const idle = daysBetween(d.stageSince, today);
  const smb = ds.org.profile.id === 'smb';
  const first = d.name.split(' ')[0];
  const ago = (n: number) => (n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`);
  switch (d.stage) {
    case 'lead': return { text: `${first} came in from ${d.source} ${ago(idle)} and has not been contacted.`, next: idle >= 1 ? `Call now. Leads called within 5 minutes book about 3 times as often.` : `${d.owner.split(' ')[0]} should call within 5 minutes.`, urgent: idle >= 1 };
    case 'booked': return { text: `${smb ? 'Meeting' : 'Call'} is set with ${d.closer || 'a closer'}. ${d.activities.some(a => a.kind === 'noshow') ? 'They missed the first one, so this is the rebook.' : ''}`, next: 'Send the confirmation text and the pre-call video the day before.', urgent: false };
    case 'held': return { text: `${smb ? 'Discovery' : 'The call'} happened ${ago(idle)}. No decision yet.`, next: idle > 2 ? `Overdue. ${d.closer.split(' ')[0] || 'The closer'} should follow up today with ${smb ? 'a recap and the proposal' : 'the payment plan'}.` : `Follow up within 48 hours of the call.`, urgent: idle > 2 };
    case 'proposal': return { text: `${smb ? 'Proposal' : 'Follow up'} sent ${ago(idle)} for ${money(d.value)}.`, next: idle > 4 ? `Going cold. Book a decision call, do not send another email.` : `Book a short decision call before the end of the week.`, urgent: idle > 4 };
    case 'won': return { text: `Closed for ${money(d.value)}.`, next: smb ? 'Hand off to delivery and book kickoff within five business days.' : 'Onboarding should go out within 48 hours.', urgent: false };
    default: return { text: `Lost${d.lostReason ? `: ${d.lostReason.toLowerCase()}` : ''}.`, next: 'Add to the 90 day re-engagement sequence.', urgent: false };
  }
}
