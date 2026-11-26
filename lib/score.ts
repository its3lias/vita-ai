/**
 * Lead scoring, done by the Lead Scorer agent. Every deal gets 1 to 99 from
 * signals the demo data actually has: how well its source converts, where it is
 * in the pipeline, how fresh it is, engagement, and fit. Reasons come with it.
 */
import type { ChannelId, Dataset } from './types';
import { aggregate, periodDays } from './metrics';
import { daysBetween, type Deal } from './crm';

export interface Score { score: number; label: 'Hot' | 'Warm' | 'Cold' | 'Customer' | 'Closed'; reasons: string[] }

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

/** How each channel converts leads to closes over 90 days, relative to the average. */
export function channelLift(ds: Dataset) {
  const a = aggregate(ds, periodDays(ds, 90));
  const overall = a.total.lead ? a.total.closed / a.total.lead : 0;
  const out = {} as Record<ChannelId, number>;
  ds.channels.forEach(c => { const t = a.ch[c.id]; out[c.id] = overall && t.lead ? t.closed / t.lead / overall : 1; });
  return out;
}

export function scoreDeal(ds: Dataset, d: Deal, lift: Record<ChannelId, number>, today: string): Score {
  if (d.stage === 'won') return { score: 99, label: 'Customer', reasons: ['Closed won'] };
  const reasons: [number, string][] = [];
  let s = 42;
  const l = d.channel ? lift[d.channel] ?? 1 : 1;
  const src = Math.max(-14, Math.min(20, Math.round((l - 1) * 16)));
  s += src;
  if (src >= 6) reasons.push([src, `${d.source} leads close ${l.toFixed(1)}x the average`]);
  if (src <= -6) reasons.push([-src, `${d.source} leads close below average`]);
  const stageBoost: Record<string, number> = { lead: 0, booked: 14, held: 20, proposal: 24, lost: -18 };
  s += stageBoost[d.stage] ?? 0;
  if (d.stage === 'proposal') reasons.push([24, ds.org.profile.id === 'smb' ? 'Has a proposal in hand' : 'Heard the offer and is deciding']);
  if (d.stage === 'held') reasons.push([20, 'Took the call']);
  const age = daysBetween(d.created, today);
  if (age <= 1) { s += 12; reasons.push([12, age === 0 ? 'Came in today' : 'Came in yesterday']); }
  else if (age > 21) { s -= 10; reasons.push([10, `${age} days since first contact`]); }
  if (d.activities.some(a => a.kind === 'noshow')) { s -= 12; reasons.push([12, 'Missed a call']); }
  const notes = d.activities.filter(a => a.kind === 'note' || a.kind === 'call' || a.kind === 'email').length;
  if (notes >= 2) { s += 6; reasons.push([6, 'Engaged across several touches']); }
  if (ds.org.profile.id === 'smb' && /CEO|COO|CFO|VP/.test(d.title)) { s += 9; reasons.push([9, `${d.title} is a decision maker`]); }
  const avg = ds.org.profile.offers[1].value;
  if (d.value > avg * 1.15) { s += 4; reasons.push([4, 'Above average deal size']); }
  s += Math.round((hash(d.id) - 0.5) * 12);
  const score = Math.max(1, Math.min(98, Math.round(s)));
  if (d.stage === 'lost') return { score: Math.min(score, 30), label: 'Closed', reasons: [d.lostReason ? `Lost: ${d.lostReason}` : 'Lost'] };
  return { score, label: score >= 72 ? 'Hot' : score >= 50 ? 'Warm' : 'Cold', reasons: reasons.sort((a, b) => b[0] - a[0]).slice(0, 3).map(r => r[1]) };
}

export function scoreAll(ds: Dataset, deals: Deal[]) {
  const lift = channelLift(ds);
  const today = ds.days[ds.days.length - 1].date;
  return Object.fromEntries(deals.map(d => [d.id, scoreDeal(ds, d, lift, today)])) as Record<string, Score>;
}
