/**
 * Conversations: one thread per contact across SMS, email, calls and DMs.
 * Seeded from each deal's real timeline, so what the inbox shows matches the
 * CRM. Messages the presenter or an agent sends during the demo are added on top.
 */
import type { Dataset } from './types';
import { daysBetween, type Deal, type Msg, type StageId } from './crm';
import { money } from './format';

function seeded(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}
const t = (h: number, m: number) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

/** Names the agents use in the inbox */
export const AGENT_BY = { speed: 'Speed-to-Lead agent', show: 'Show-Rate agent', follow: 'Follow-Up agent' };

export function seedThread(ds: Dataset, d: Deal): Msg[] {
  const r = seeded('inbox' + d.id);
  const smb = ds.org.profile.id === 'smb';
  const first = d.name.split(' ')[0];
  const setter = (d.owner && d.owner !== 'Self-booked' ? d.owner : ds.reps.find(x => x.role === 'setter')!.name).split(' ')[0];
  const closer = (d.closer || ds.reps.find(x => x.role === 'closer')!.name).split(' ')[0];
  const out: Msg[] = [];
  let n = 0;
  // Messages on the same day keep their order: each one lands a few minutes after the last
  const clock: Record<string, number> = {};
  const add = (date: string, dir: Msg['dir'], channel: Msg['channel'], text: string, by: string, extra: Partial<Msg> = {}) => {
    const mins = clock[date] === undefined ? 8 * 60 + Math.floor(r() * 300) : clock[date] + (dir === 'in' ? 3 + Math.floor(r() * 40) : 1 + Math.floor(r() * 6));
    clock[date] = Math.min(mins, 22 * 60);
    out.push({ id: `${d.id}-s${n++}`, dir, channel, text, date, time: t(Math.floor(clock[date] / 60), clock[date] % 60), by, ...extra });
  };
  const viaDm = d.source.toLowerCase().includes('dm') || d.source.toLowerCase().includes('instagram');
  const ch: Msg['channel'] = smb ? 'email' : viaDm ? 'dm' : 'sms';

  // First touch: the Speed-to-Lead agent replies inside a minute
  const created = d.activities.find(a => a.kind === 'created')?.date || d.created;
  if (smb) {
    add(created, 'in', 'email', `Hi, we're looking at options for ${d.company ? d.company + "'s" : 'our'} operations rollout this quarter. Can someone walk us through pricing?`, d.name, { subject: 'Pricing question' });
    add(created, 'out', 'email', `Hi ${first}, thanks for reaching out. Happy to walk you through it. Here are two times for a 30 minute call with ${setter}: Tuesday 10:00 or Wednesday 2:00. Which works?`, AGENT_BY.speed, { subject: 'Re: Pricing question' });
  } else {
    add(created, 'out', ch, `Hey ${first}, it's ${setter} from ${ds.org.name}. Saw you just checked out the program. What's the main goal you want to hit in the next 90 days?`, AGENT_BY.speed);
    add(created, 'in', ch, pickOne(r, ['Lose 20 pounds before summer honestly', 'Get stronger and stop starting over every month', 'Mainly fat loss, I have a wedding in June', 'Build a routine I can actually stick to']), d.name);
  }
  if (d.stage === 'lead') return out;

  const set = d.activities.find(a => a.kind === 'set');
  if (set) {
    if (!smb) add(set.date, 'out', ch, `Love that. Easiest next step is a quick call with ${closer} to map it out. I booked you in, you'll get a confirmation now.`, d.owner === 'Self-booked' ? AGENT_BY.speed : d.owner);
    add(set.date, 'out', smb ? 'email' : 'sms', smb ? `Confirmed: ${d.company || 'your team'} and ${ds.org.name}, 30 minutes with ${closer}. Agenda and a short case study attached.` : `You're confirmed with ${closer}. Reply C to confirm or R to reschedule.`, AGENT_BY.show, smb ? { subject: 'Meeting confirmed' } : {});
    if (!smb) add(set.date, 'in', 'sms', 'C', d.name);
  }
  const noshow = d.activities.find(a => a.kind === 'noshow');
  if (noshow) {
    add(noshow.date, 'out', smb ? 'email' : 'sms', smb ? `Hi ${first}, sorry we missed you today. Want to grab another time this week?` : `Hey ${first}, we missed you on the call. No stress. Want me to grab you a new time tomorrow?`, AGENT_BY.show, smb ? { subject: 'Missed you today' } : {});
    if (r() < 0.5) add(noshow.date, 'in', smb ? 'email' : 'sms', smb ? 'Apologies, got pulled into a board prep. Thursday?' : 'So sorry, work ran late. Tomorrow works', d.name);
  }
  const call = d.activities.find(a => a.kind === 'call');
  if (call) add(call.date, 'out', 'call', `${smb ? 'Discovery' : 'Sales'} call with ${closer}. AI summary: ${smb ? 'pain is slow onboarding of new sites, timeline Q2, COO signs' : 'goal is fat loss for an event, has tried apps before, price came up, wants to start soon'}.`, d.closer || closer, { duration: 28 + Math.floor(r() * 30) });
  if (d.stage === 'proposal' || d.stage === 'held') {
    const day = d.activities.find(a => a.kind === 'proposal' || a.kind === 'email')?.date || call?.date || d.stageSince;
    add(day, 'out', 'email', smb ? `Hi ${first}, as promised, the proposal is attached: ${d.product || ds.org.profile.offers[1].name}, ${money(d.value)}, with a phased start. Happy to walk your CFO through it.` : `Hey ${first}, great call today. Here's the plan we talked about and the payment options. Spots for Monday's start close Friday.`, d.closer || closer, { subject: smb ? 'Proposal' : 'Your plan' });
    if (r() < 0.55) add(day, 'in', 'email', smb ? 'Thanks. Sharing internally, will come back by end of week.' : 'Thank you! Talking to my partner tonight and will let you know', d.name);
  }
  if (d.stage === 'won') {
    add(d.stageSince, 'in', smb ? 'email' : 'sms', smb ? "Signed copy attached. Let's get kickoff on the calendar." : "Just paid, let's go!", d.name);
    add(d.stageSince, 'out', smb ? 'email' : 'sms', smb ? `Welcome aboard, ${first}. Your delivery lead will reach out today to book kickoff.` : `Welcome in, ${first}! Your onboarding link is on the way.`, AGENT_BY.follow);
  }
  if (d.stage === 'lost') add(d.stageSince, 'in', smb ? 'email' : 'sms', smb ? "We're going to hold off for now. Will revisit next year." : "I'm going to pass for now, thanks though", d.name);
  return out;
}
function pickOne<T>(r: () => number, a: T[]) { return a[Math.floor(r() * a.length)]; }

/** Threads worth showing: anyone touched in the last 21 days. Newest first. */
export function inboxThreads(ds: Dataset, deals: Deal[], extra: Record<string, Msg[]>, today: string) {
  return deals
    .filter(d => extra[d.id]?.length || daysBetween(d.stageSince, today) <= 21 || d.stage === 'lead')
    .map(d => {
      const msgs = [...seedThread(ds, d), ...(extra[d.id] || [])].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const last = msgs[msgs.length - 1];
      return { deal: d, msgs, last, unread: last?.dir === 'in' && daysBetween(last.date, today) <= 2 && !(extra[d.id] || []).some(m => m.dir === 'out' && m.date >= last.date) };
    })
    .filter(x => x.last)
    .sort((a, b) => (b.last.date + b.last.time).localeCompare(a.last.date + a.last.time));
}

/** The Follow-Up agent's suggested reply for where the deal is. */
export function suggestReply(ds: Dataset, d: Deal, stage: StageId) {
  const first = d.name.split(' ')[0];
  const smb = ds.org.profile.id === 'smb';
  const closer = (d.closer || ds.reps.find(x => x.role === 'closer')!.name).split(' ')[0];
  switch (stage) {
    case 'lead': return smb ? `Hi ${first}, thanks for reaching out. Do you have 30 minutes Tuesday or Wednesday to walk through what you need?` : `Hey ${first}! What's the number one thing you want to change in the next 90 days?`;
    case 'booked': return smb ? `Hi ${first}, looking forward to our call. Anything specific you want us to cover?` : `Hey ${first}, you're all set with ${closer}. Quick tip: have your goal and your schedule handy and it'll be a great call.`;
    case 'held': return smb ? `Hi ${first}, thanks again for the time. I'll send the proposal today. Is the COO the right person to include?` : `Hey ${first}, really enjoyed the call. Did you get a chance to look at the plan? Happy to answer anything.`;
    case 'proposal': return smb ? `Hi ${first}, checking in on the proposal. Would a 15 minute call with your CFO this week help get to a decision?` : `Hey ${first}, spots for Monday's start close Friday. Want me to hold one for you?`;
    case 'won': return smb ? `Hi ${first}, your kickoff is being scheduled now. Anything we should know before we start?` : `Welcome in ${first}! Your first check-in is Monday. So excited for this.`;
    default: return smb ? `Hi ${first}, it's been a while. Anything changed on your side since we last spoke?` : `Hey ${first}, just checking in. Still thinking about your goal for this year?`;
  }
}

/** A plausible reply from the contact after the presenter sends something. */
export function autoReply(ds: Dataset, d: Deal, stage: StageId) {
  const smb = ds.org.profile.id === 'smb';
  const opts: Record<string, string[]> = {
    lead: smb ? ['Wednesday at 2 works.', 'Tuesday 10 is good, send an invite.'] : ['Lose about 20 pounds and feel better', 'Honestly just consistency'],
    booked: smb ? ['Mostly pricing and timeline.', 'Will bring our ops lead too.'] : ['Sounds good, see you then!', 'Will do, thanks!'],
    held: smb ? ['Yes, please include her.', 'Send it over, thanks.'] : ['Yes! Just going over it tonight', 'Can I do the payment plan?'],
    proposal: smb ? ['Let me check with the CFO. Thursday might work.', 'Yes, Thursday 11?'] : ['Yes please hold one!', 'Can we talk tomorrow?'],
  };
  const list = opts[stage] || (smb ? ['Thanks, will get back to you.'] : ['Thank you!']);
  return list[Math.floor(Math.random() * list.length)];
}
