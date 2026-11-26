/**
 * The AI Team. Each agent owns one job, runs on its own (on a trigger or a
 * schedule), shows its work, and asks before anything it cannot undo.
 * Everything an agent reports is computed from the same demo data the rest of
 * the app shows, so its numbers always match the CRM and dashboards.
 */
import type { Dataset } from './types';
import { aggregate, periodDays, platformStats } from './metrics';
import { daysBetween, type Deal } from './crm';
import type { Score } from './score';
import { fallbackAnswer } from './ask';
import { money, num, pct } from './format';

export interface Agent {
  id: string;
  name: string;
  role: string;
  job: string;
  trigger: string;
  tools: string[];
  /** Minutes of human work each action replaces */
  minutesEach: number;
}

export interface Proposal {
  id: string;
  agent: string;
  title: string;
  detail: string;
  effect: string;
  /** What approving does in the app */
  apply: { kind: 'lose'; ids: string[]; reason: string } | { kind: 'route'; ids: string[]; to: string } | { kind: 'text'; ids: string[]; text: string } | { kind: 'note'; ids: string[]; text: string } | { kind: 'none' };
}

export interface FeedItem { agent: string; text: string; minsAgo: number; dealId?: string }
export interface Post { agent: string; time: string; title: string; lines: string[] }

export function agentsFor(ds: Dataset): Agent[] {
  const smb = ds.org.profile.id === 'smb';
  const L = ds.org.profile;
  return [
    { id: 'scorer', name: 'Lead Scorer', role: 'Scores and routes every new lead', minutesEach: 4,
      job: `Scores every new lead from 1 to 99 using how well its source converts, fit, engagement and timing, then routes the hot ones to the ${L.labels.setter.toLowerCase()} most likely to book them.`,
      trigger: 'On every new lead', tools: [L.crm, 'Vita CRM', smb ? 'LinkedIn Ads' : 'Meta Ads'] },
    { id: 'speed', name: 'Speed-to-Lead', role: smb ? 'Answers inbound in under a minute' : 'Texts every lead in under a minute', minutesEach: 6,
      job: smb ? 'Replies to every inbound demo request within a minute, qualifies it, and offers times with the right SDR.' : 'Texts or DMs every new lead within 60 seconds, asks their goal, and books the call straight onto a closer\'s calendar.',
      trigger: 'On every new lead', tools: smb ? ['HubSpot', 'Gmail', 'Calendly'] : ['SMS', 'Instagram DMs', 'Calendly'] },
    { id: 'show', name: 'Show-Rate', role: smb ? 'Confirms meetings and preps the AE' : 'Confirms calls and rebooks no-shows', minutesEach: 5,
      job: smb ? 'Confirms every meeting, sends the agenda and a pre-call brief to the account exec, and rebooks no-shows.' : 'Sends confirmations and reminders before every call, and texts no-shows within 5 minutes to rebook them.',
      trigger: 'Before and after every call', tools: smb ? ['Calendly', 'Gmail', 'Gong'] : ['SMS', 'Calendly'] },
    { id: 'pipeline', name: 'Pipeline Keeper', role: 'Keeps the CRM clean and current', minutesEach: 3,
      job: 'Updates deal stages from call transcripts, flags stale deals, merges duplicates, and makes sure every deal has a next step.',
      trigger: 'Every hour', tools: ['Vita CRM', smb ? 'Gong' : 'Fathom'] },
    { id: 'coach', name: 'Call Coach', role: 'Reviews every sales call', minutesEach: 25,
      job: `Listens to every ${smb ? 'discovery' : 'sales'} call, scores it against the playbook, and writes coaching notes for each ${L.labels.closer.toLowerCase()}.`,
      trigger: 'After every call', tools: [smb ? 'Gong' : 'Fathom', 'Company Brain'] },
    { id: 'analyst', name: 'Tracking Analyst', role: 'Daily numbers and anomaly alerts', minutesEach: 45,
      job: 'Posts the daily numbers at 7:00 AM, watches every channel and rep for anything that moved more than 10%, and answers questions about the business.',
      trigger: 'Daily at 7:00 AM and on alerts', tools: [L.payments, L.crm, L.platform, 'Vita tracking'] },
    { id: 'ads', name: 'Ads Optimizer', role: 'Moves budget to what closes', minutesEach: 30,
      job: `Judges every campaign on verified revenue, not what ${L.platform} reports, and proposes budget moves. Never changes spend without approval.`,
      trigger: 'Daily at 9:00 AM', tools: [`${L.platform} Ads`, `${L.platform2} Ads`, L.payments] },
  ];
}

const first = (n: string) => n.split(' ')[0];

/** Proposals waiting on a person, built from the live CRM and data. */
export function proposalsFor(ds: Dataset, deals: Deal[], scores: Record<string, Score>, today: string): Proposal[] {
  const out: Proposal[] = [];
  const smb = ds.org.profile.id === 'smb';
  const setters = ds.reps.filter(r => r.role === 'setter');
  const behind = setters[setters.length - 1], top = setters[0];

  const stale = deals.filter(d => (d.stage === 'proposal' || d.stage === 'held') && daysBetween(d.stageSince, today) > 10);
  if (stale.length) out.push({ id: `pipe-stale-${today}`, agent: 'pipeline', title: `Close out ${stale.length} stale ${stale.length === 1 ? 'deal' : 'deals'}`,
    detail: `${stale.slice(0, 3).map(d => d.name).join(', ')}${stale.length > 3 ? ` and ${stale.length - 3} more` : ''} have had no reply in over 10 days. Mark them lost and add them to the 90 day re-engagement sequence.`,
    effect: 'Moves them to lost. You can move any of them back.', apply: { kind: 'lose', ids: stale.map(d => d.id), reason: 'No reply in 10 days, moved by Pipeline Keeper' } });

  const hotFromBehind = deals.filter(d => d.stage === 'lead' && d.owner === behind.name && scores[d.id]?.label === 'Hot');
  const hotLeads = hotFromBehind.length ? hotFromBehind : deals.filter(d => d.stage === 'lead' && d.owner === behind.name).slice(0, 2);
  if (hotLeads.length) out.push({ id: `score-route-${today}`, agent: 'scorer', title: `Route ${hotLeads.length} hot ${hotLeads.length === 1 ? 'lead' : 'leads'} from ${first(behind.name)} to ${first(top.name)}`,
    detail: `${first(behind.name)} has not called ${hotLeads.map(d => first(d.name)).join(' and ')} yet and books at about half ${first(top.name)}'s rate. Hot leads called in the first hour book far more often.`,
    effect: `Changes the owner to ${top.name}.`, apply: { kind: 'route', ids: hotLeads.map(d => d.id), to: top.name } });

  const noShows = deals.filter(d => d.activities.some(a => a.kind === 'noshow') && daysBetween(d.stageSince, today) <= 7 && d.stage !== 'won');
  if (noShows.length) out.push({ id: `show-rebook-${today}`, agent: 'show', title: `Send a rebook offer to ${noShows.length} ${noShows.length === 1 ? 'no-show' : 'no-shows'} from this week`,
    detail: `${noShows.slice(0, 3).map(d => d.name).join(', ')}${noShows.length > 3 ? ` and ${noShows.length - 3} more` : ''}. Rebook texts sent within a day win back about a third of no-shows.`,
    effect: 'Sends one message to each. Shows up in Conversations.', apply: { kind: 'text', ids: noShows.map(d => d.id), text: smb ? 'Hi {first}, sorry we missed each other this week. Want to grab 20 minutes Thursday or Friday?' : 'Hey {first}, we missed you this week. Want me to grab you a new time? I have tomorrow at 11 or 4.' } });

  const cur = aggregate(ds, periodDays(ds, 30));
  const closers = ds.reps.filter(r => r.role === 'closer');
  const rate = (id: string) => (cur.reps[id].showed ? cur.reps[id].closed / cur.reps[id].showed : 0);
  const low = [...closers].sort((a, b) => rate(a.id) - rate(b.id))[0], best = [...closers].sort((a, b) => rate(b.id) - rate(a.id))[0];
  const lowDeals = deals.filter(d => d.closer === low.name && (d.stage === 'held' || d.stage === 'proposal')).slice(0, 3);
  if (low.id !== best.id) out.push({ id: `coach-${today}`, agent: 'coach', title: `Share coaching notes with ${first(low.name)}`,
    detail: `${first(low.name)} closes ${Math.round(rate(low.id) * 100)}% against ${first(best.name)}'s ${Math.round(rate(best.id) * 100)}%. On the last 10 calls ${first(low.name)} presented price before the prospect said the goal back. ${first(best.name)} never does.`,
    effect: `Adds the notes to ${first(low.name)}'s open deals and their 1:1 doc.`, apply: { kind: 'note', ids: lowDeals.map(d => d.id), text: `Coaching from Call Coach: restate the prospect's goal and deadline before presenting the offer. Listen to ${first(best.name)}'s last closed call for the wording.` } });

  const camps = ds.channels.flatMap(c => c.campaigns.map((cp, i) => ({ c, cp, t: cur.camp[c.id][i] }))).filter(x => x.c.id === 'ads' && x.t.cost > 0);
  const byCpc = [...camps].sort((a, b) => (a.t.closed ? a.t.cost / a.t.closed : a.t.cost * 1e3) - (b.t.closed ? b.t.cost / b.t.closed : b.t.cost * 1e3));
  if (byCpc.length >= 2) {
    const w = byCpc[byCpc.length - 1], b = byCpc[0];
    const daily = Math.round((w.t.cost / 30) * 0.3);
    out.push({ id: `ads-shift-${today}`, agent: 'ads', title: `Move ${money(daily)} a day from ${w.cp.name} to ${b.cp.name}`,
      detail: `${w.cp.name} costs ${w.t.closed ? money(w.t.cost / w.t.closed) + ' per close' : money(w.t.cost) + ' with no closes'} over 30 days. ${b.cp.name} closes at ${money(b.t.cost / Math.max(1, b.t.closed))}. ${ds.org.profile.platform} reports both as profitable.`,
      effect: `Schedules the budget change in ${ds.org.profile.platform} Ads for tomorrow morning (simulated in this demo).`, apply: { kind: 'none' } });
  }
  return out;
}

/** Recent work, newest first. Built from real deals so names and numbers line up. */
export function feedFor(ds: Dataset, deals: Deal[], scores: Record<string, Score>, today: string): FeedItem[] {
  const out: FeedItem[] = [];
  const smb = ds.org.profile.id === 'smb';
  const recent = [...deals].filter(d => d.stage !== 'lost').sort((a, b) => b.created.localeCompare(a.created));
  let m = 2;
  for (const d of recent.slice(0, 14)) {
    const s = scores[d.id];
    if (d.stage === 'lead') {
      out.push({ agent: 'scorer', text: `Scored ${d.name} ${s.score} (${s.label}) from ${d.source}, routed to ${first(d.owner)}`, minsAgo: m, dealId: d.id });
      out.push({ agent: 'speed', text: `${smb ? 'Replied to' : 'Texted'} ${d.name} in ${20 + (d.id.length * 7) % 40} seconds`, minsAgo: m + 1, dealId: d.id });
    } else if (d.stage === 'booked') {
      out.push({ agent: 'show', text: `Confirmed ${d.name}'s ${smb ? 'meeting' : 'call'} with ${first(d.closer || 'the closer')} and sent the reminder`, minsAgo: m, dealId: d.id });
    } else if (d.stage === 'held') {
      out.push({ agent: 'pipeline', text: `Moved ${d.name} to ${smb ? 'Discovery done' : 'Call held'} from the call transcript`, minsAgo: m, dealId: d.id });
      out.push({ agent: 'coach', text: `Scored ${first(d.closer || 'the')}'s call with ${d.name}: ${62 + (d.name.length * 3) % 30}/100`, minsAgo: m + 3, dealId: d.id });
    } else if (d.stage === 'won') {
      out.push({ agent: 'pipeline', text: `Matched ${money(d.value)} payment from ${d.name} to the deal and marked it won`, minsAgo: m, dealId: d.id });
    } else if (d.stage === 'proposal') {
      out.push({ agent: 'pipeline', text: `Set a follow up for ${d.name} so the deal has a next step`, minsAgo: m, dealId: d.id });
    }
    m += 9 + (d.id.length % 13);
  }
  out.push({ agent: 'analyst', text: 'Posted the daily numbers in #team', minsAgo: 95 });
  out.push({ agent: 'ads', text: `Checked every campaign against ${ds.org.profile.payments} payments`, minsAgo: 210 });
  return out.sort((a, b) => a.minsAgo - b.minsAgo);
}

/** Headline numbers per agent for the last 30 days, from the data. */
export function agentStats(ds: Dataset, deals: Deal[], scores: Record<string, Score>) {
  const a = aggregate(ds, periodDays(ds, 30));
  const T = a.total;
  const smb = ds.org.profile.id === 'smb';
  const hot = Object.values(scores).filter(s => s.label === 'Hot').length;
  const stats: Record<string, { value: string; label: string; actions: number }> = {
    scorer: { value: num(T.lead), label: 'leads scored', actions: T.lead },
    speed: { value: smb ? '41 sec' : '38 sec', label: 'average first reply', actions: Math.round(T.lead * 0.92) },
    show: { value: `${Math.round(pct(T.showed, T.booked))}%`, label: 'show rate', actions: T.booked * 3 },
    pipeline: { value: num(deals.length), label: 'deals kept current', actions: Math.round(deals.length * 1.6) },
    coach: { value: num(T.showed), label: 'calls reviewed', actions: T.showed },
    analyst: { value: '30', label: 'daily reports', actions: 30 + 12 },
    ads: { value: num(ds.channels.find(c => c.id === 'ads')!.campaigns.length), label: 'campaigns watched', actions: 30 * 4 },
  };
  return { stats, hot };
}

/** The #team channel: what the agents posted this morning. */
export function postsFor(ds: Dataset, deals: Deal[], scores: Record<string, Score>, today: string): Post[] {
  const y = aggregate(ds, periodDays(ds, 1, 1)), w = aggregate(ds, periodDays(ds, 7)), pw = aggregate(ds, periodDays(ds, 7, 7));
  const L = ds.org.profile;
  const m = platformStats(ds, w, L.platform);
  const newLeads = deals.filter(d => d.stage === 'lead');
  const hot = newLeads.filter(d => scores[d.id]?.label === 'Hot').sort((a, b) => scores[b.id].score - scores[a.id].score);
  const booked = deals.filter(d => d.stage === 'booked');
  const stale = deals.filter(d => (d.stage === 'proposal' || d.stage === 'held') && daysBetween(d.stageSince, today) > 4);
  const sr = pct(w.total.showed, w.total.booked), psr = pct(pw.total.showed, pw.total.booked);
  const posts: Post[] = [
    { agent: 'analyst', time: '07:00', title: 'Yesterday in numbers', lines: [
      `${money(y.total.cash)} collected, ${money(y.total.rev)} contracted from ${num(y.total.closed)} ${y.total.closed === 1 ? 'close' : 'closes'}.`,
      `${num(y.total.lead)} leads, ${num(y.total.booked)} calls booked, show rate ${Math.round(pct(y.total.showed, y.total.booked)) || 0}%.`,
      `This week the show rate is ${Math.round(sr)}%, ${sr >= psr ? 'up' : 'down'} from ${Math.round(psr)}% last week.`,
      `${L.platform} claimed ${num(m.reportedLeads)} leads this week. ${num(m.verifiedLeads)} were real.`,
    ] },
    { agent: 'scorer', time: '07:12', title: `${newLeads.length} new leads waiting, ${hot.length} hot`, lines: hot.slice(0, 3).map(d => `${d.name}, ${scores[d.id].score}: ${scores[d.id].reasons[0] || d.source}. Routed to ${first(d.owner)}.`) },
    { agent: 'show', time: '07:30', title: `Confirmed ${Math.max(0, booked.length - 1)} of ${booked.length} upcoming ${L.id === 'smb' ? 'meetings' : 'calls'}`, lines: [booked.length > 1 ? `Still waiting on ${booked[booked.length - 1].name}. I'll text again at noon.` : 'Everyone on the calendar has confirmed.'] },
    { agent: 'pipeline', time: '08:05', title: `${stale.length} deals need a follow up today`, lines: stale.slice(0, 3).map(d => `${d.name}, ${money(d.value)}, quiet for ${daysBetween(d.stageSince, today)} days. Owner: ${first(d.closer || d.owner)}.`) },
  ];
  return posts.filter(p => p.lines.length);
}

/** @mention an agent in #team. Answers are worked out from the data, like the rest of the demo. */
export function askAgent(ds: Dataset, agentId: string, question: string, deals: Deal[], scores: Record<string, Score>, today: string): string {
  const q = question.toLowerCase();
  const open = deals.filter(d => ['lead', 'booked', 'held', 'proposal'].includes(d.stage));
  switch (agentId) {
    case 'scorer': {
      const top = [...open].sort((a, b) => scores[b.id].score - scores[a.id].score).slice(0, 5);
      return `Your hottest open leads right now:\n${top.map((d, i) => `${i + 1}. ${d.name}, ${scores[d.id].score} (${d.source}). ${scores[d.id].reasons[0] || ''}`).join('\n')}\nI'd call the top two first. They're already in the dialer queue.`;
    }
    case 'pipeline': {
      const stale = open.filter(d => daysBetween(d.stageSince, today) > 4).sort((a, b) => b.value - a.value);
      return stale.length ? `${stale.length} open deals have gone quiet for more than 4 days, worth ${money(stale.reduce((s, d) => s + d.value, 0))}. Biggest: ${stale.slice(0, 3).map(d => `${d.name} (${money(d.value)}, ${daysBetween(d.stageSince, today)} days)`).join(', ')}. Want me to set follow ups for the owners?` : 'Every open deal has had a touch in the last 4 days. Nothing stale.';
    }
    case 'show': {
      const booked = deals.filter(d => d.stage === 'booked');
      return `${booked.length} ${ds.org.profile.id === 'smb' ? 'meetings' : 'calls'} on the calendar. ${Math.max(0, booked.length - 1)} confirmed. Reminders go out 24 hours and 1 hour before, and anyone who misses gets a rebook text within 5 minutes.`;
    }
    case 'speed': return `Average first reply this month was under a minute on every lead, day or night. ${open.filter(d => d.stage === 'lead').length} new leads are waiting on a ${ds.org.profile.labels.setter.toLowerCase()} call; I've already sent each one a message.`;
    case 'ads': case 'coach': case 'analyst': default:
      if (agentId === 'ads' || /ad|budget|campaign|roas|spend/.test(q)) return fallbackAnswer(ds, 30, /best|worst|cut/.test(q) ? question : 'Which channel should get more budget?');
      if (agentId === 'coach' || /coach|closer|close rate/.test(q)) return fallbackAnswer(ds, 30, question.includes('closer') ? question : `Who is my best ${ds.org.profile.labels.closer.toLowerCase()}?`);
      return fallbackAnswer(ds, 30, question);
  }
}
