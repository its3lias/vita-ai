/**
 * AI Clone demo content: answers in the person's own voice (first person),
 * guardrails for what it should not answer, and the monthly performance view.
 */
import type { Dataset, DemoId } from './types';
import { aggregate, periodDays, setterPace } from './metrics';
import { money } from './format';
import type { Ctx } from './brain';

export interface Audience { id: string; label: string; who: string }
export interface CloneAnswer { q: string; keys: string[]; audience: string; answer: (c: Ctx, ds: Dataset) => string; cites: [string, string][] }
export interface Guard { keys: string[]; topic: string; answer: (c: Ctx) => string }

const ONLINE_AUD: Audience[] = [{ id: 'client', label: 'A client asks', who: 'A client, by voice' }, { id: 'team', label: 'Your team asks', who: 'An assistant coach' }];
const SMB_AUD: Audience[] = [{ id: 'newhire', label: 'A new hire asks', who: 'A new hire, by voice' }, { id: 'leadership', label: 'Leadership asks', who: 'The CEO' }];

/** Where the clone's material comes from, shown on the clone card. [type, where] */
export const CLONE_MATERIAL: Record<DemoId, [string, string][]> = {
  online: [['Coaching call recordings', 'Zoom'], ['Group calls and Q&As', 'Zoom'], ['Program and course', 'Kajabi'], ['SOPs and frameworks', 'Google Drive'], ['DMs and voice notes', 'Instagram and Voxer']],
  smb: [['Recorded team trainings', 'Zoom'], ['Past proposals', 'Google Drive'], ['Sales calls', 'Gong'], ['Playbook and SOPs', 'Google Drive'], ['Deal desk threads', 'Slack']],
};

const ONLINE_QA: CloneAnswer[] = [
  { audience: 'client', q: "My knee is sore after yesterday. What would you have me do in today's session?", keys: ['knee', 'sore', 'achy', 'tight', "today's session"],
    answer: c => `Good call checking in. If it's sore but not sharp, we keep you training and just take the knee out of it today. Swap the squats and lunges for hip hinges and glute bridges, keep your upper body work as written, and finish with ten easy minutes on the bike. If it's still sore tomorrow, or it's sharp or swollen at any point, I want you to see a physio before we load legs again. Send me a voice note after the session and tell me how it felt. ${c.cloneFirst}`,
    cites: [['Coaching call recordings', 'Q&A: training around knee pain'], ['Program and course', 'Module 4: modifications'], ['DMs and voice notes', 'Past check-ins about knee soreness']] },
  { audience: 'client', q: 'I missed three workouts this week. Should I double up this weekend?', keys: ['missed', 'double up', 'skipped', 'fell off', 'behind on workouts'],
    answer: () => "No, please don't double up. That's how people get hurt and then miss two weeks instead of one. Pick the two sessions that matter most this week, the lower body day and the full body day, and do those. Next week we start fresh. One missed week doesn't undo anything. Quitting does.",
    cites: [['Group calls and Q&As', 'Group call: getting back on track'], ['DMs and voice notes', 'Voice notes to clients who missed a week']] },
  { audience: 'client', q: "I'm eating out tonight. What should I order?", keys: ['eating out', 'restaurant', 'dinner out', 'what should i order', 'menu'],
    answer: () => "Easy. Look for a protein you can see, like steak, chicken or fish, then a vegetable side, then decide if you want the carb or the drink, not both. If you want dessert, share it. And don't skip lunch to 'save up', you'll just overeat. Enjoy the night.",
    cites: [['Program and course', 'Module 2: eating out guide'], ['DMs and voice notes', 'Client DMs about restaurants']] },
  { audience: 'client', q: "My weight hasn't moved in two weeks. What do I change?", keys: ['plateau', 'not moving', "hasn't moved", 'stuck', 'stalled', 'weight'],
    answer: () => "Two weeks flat is normal, so don't change anything yet. Send me your daily weights and your steps for the last 14 days. If your average is flat and your steps dropped, we fix steps first. If steps are good, we'll take about 150 calories off and keep protein the same. We decide on the trend, not on one morning.",
    cites: [['Coaching call recordings', 'Calls: handling plateaus, 22 examples'], ['SOPs and frameworks', 'Adjustment framework']] },
  { audience: 'client', q: 'How much protein should I be eating?', keys: ['protein', 'how much should i eat', 'calories', 'macros', 'shake'],
    answer: () => "Aim for about one gram per pound of your goal weight, spread over three or four meals. Don't stress about hitting it to the gram. If you're close most days, that's a win. Easiest wins are a palm of protein at every meal and a shake if you're short at night.",
    cites: [['Program and course', 'Module 2: nutrition setup'], ['DMs and voice notes', 'Client questions about protein']] },
  { audience: 'team', q: 'How would you handle a client who says they want to quit?', keys: ['quit', 'cancel', 'wants to leave', 'stop coaching', 'thinking of leaving'],
    answer: () => `Don't argue and don't pitch. Get them on a call, ask what changed, and listen for the real reason. It's usually a bad week, not a bad program. Shrink the plan to three non-negotiables for two weeks and book the next check-in on the call. If they still want out, send it to support and tell me. I want to know every time.`,
    cites: [['Coaching call recordings', 'Save calls, 14 examples'], ['SOPs and frameworks', 'Retention playbook']] },
  { audience: 'team', q: 'What should good check-in feedback look like?', keys: ['check in', 'check-in', 'feedback', 'reply to a client', 'review'],
    answer: () => 'Three parts, every time. One win you noticed, said specifically. One thing to adjust, only one. Then the plan for next week in a sentence. Keep it under a minute if it is a voice note. Clients remember the win, so lead with it.',
    cites: [['DMs and voice notes', 'Top rated check-in replies'], ['SOPs and frameworks', 'Check-in template']] },
  { audience: 'team', q: 'When should we change a client\'s macros?', keys: ['macros', 'change calories', 'adjust nutrition', 'calories'],
    answer: () => 'Only after 14 days of data and only if the trend weight is flat and adherence is above 80%. If adherence is low, the fix is the plan being too hard, not the numbers. Change one thing at a time, usually 100 to 150 calories.',
    cites: [['SOPs and frameworks', 'Adjustment framework'], ['Coaching call recordings', 'Coach training: nutrition changes']] },
];

const SMB_QA: CloneAnswer[] = [
  { audience: 'newhire', q: 'How do you want a client proposal structured before it goes out?', keys: ['proposal', 'structure', 'sow', 'scope'],
    answer: () => `Start with their problem in their words, pulled straight from the discovery call. Then the outcome and the timeline: what success looks like at 90 days. Price comes last, with two options, never three. And never send it cold. Walk them through it live, then send it right after. If you're not sure it's ready, drop it in #deal-desk and I'll look before it goes.`,
    cites: [['Recorded team trainings', 'Proposal training'], ['Past proposals', 'Top 10 won proposals'], ['Playbook and SOPs', 'Proposal checklist']] },
  { audience: 'newhire', q: 'How do I run a good discovery call?', keys: ['discovery', 'first call', 'run a call', 'questions to ask'],
    answer: () => "Your job on discovery is to understand, not to pitch. I want three things before you hang up: what's broken and what it costs them, by when it has to be fixed, and who signs. Ask, then shut up. If you're talking more than 40% of the call, you're pitching. Book the next step live before you end.",
    cites: [['Sales calls', 'Calls tagged "great discovery"'], ['Recorded team trainings', 'Discovery training']] },
  { audience: 'newhire', q: 'The prospect said "just send me some info". What do I do?', keys: ['send me info', 'send info', 'brush off', 'not interested', 'email me'],
    answer: () => 'That usually means "get off the phone". Say: "Happy to. So I send the right thing, what made you take the call today?" Half the time you get the real problem. If they still want info, send one case study that matches their industry, not the deck, and book a 15 minute follow-up before you hang up.',
    cites: [['Sales calls', 'Brush off handling, 31 calls'], ['Playbook and SOPs', 'Objection guide']] },
  { audience: 'newhire', q: 'How do I handle "we already use another vendor"?', keys: ['vendor', 'competitor', 'already use', 'incumbent', 'happy with'],
    answer: () => "Good, it means they buy this. Don't trash the vendor. Ask what they'd change about it if they could, then put a number on that gap per quarter. People don't switch for features. They switch when staying costs more than moving.",
    cites: [['Sales calls', 'Competitive wins'], ['Deal desk threads', 'Switching cost examples']] },
  { audience: 'leadership', q: 'Which rep needs the most coaching right now?', keys: ['coaching', 'which rep', 'struggling', 'needs help', 'underperform'],
    answer: (c, ds) => {
      const cur = aggregate(ds, periodDays(ds, 30));
      const closers = ds.reps.filter(r => r.role === 'closer');
      const rate = (id: string) => cur.reps[id].showed ? cur.reps[id].closed / cur.reps[id].showed : 0;
      const sorted = [...closers].sort((a, b) => rate(a.id) - rate(b.id));
      const low = sorted[0], top = sorted[sorted.length - 1];
      const setters = ds.reps.filter(r => r.role === 'setter');
      const behind = setters[setters.length - 1];
      const pace = setterPace(ds, behind.id);
      return `Two people. On the closing side it's ${low.name}: ${Math.round(rate(low.id) * 100)}% close rate against ${top.name.split(' ')[0]}'s ${Math.round(rate(top.id) * 100)}% over the last 30 days. I'd have ${low.name.split(' ')[0]} shadow ${top.name.split(' ')[0]}'s next three calls. On the SDR side it's ${behind.name}, at ${money(pace.cash.done, true)} of a ${money(pace.goal, true)} month. That's an activity problem before it's a skill problem.`;
    },
    cites: [['Sales calls', 'Last 30 days, scored'], ['Deal desk threads', 'Pipeline reviews']] },
  { audience: 'leadership', q: 'How do you decide when to discount?', keys: ['discount', 'price cut', 'negotiate', 'lower the price'],
    answer: () => "We discount to buy something, never to close faster. A longer term, a case study, paying up front. If a rep asks for a discount with no trade, the answer is no. Anything over 20% means we're selling to the wrong account or the value wasn't built on discovery.",
    cites: [['Playbook and SOPs', 'Discount rules'], ['Deal desk threads', 'Discount approvals, last quarter']] },
  { audience: 'leadership', q: 'What is the biggest risk to this quarter?', keys: ['risk', 'quarter', 'forecast', 'pipeline', 'miss'],
    answer: (c, ds) => {
      const cur = aggregate(ds, periodDays(ds, 30)), prev = aggregate(ds, periodDays(ds, 30, 30));
      const down = cur.total.booked < prev.total.booked;
      return `Top of funnel. Meetings booked are ${down ? 'down' : 'only flat'} against last month, and two thirds of our closes come from meetings booked in the prior four weeks. If we don't fix SDR activity now, we feel it in six weeks. Second risk is security reviews stalling late stage deals, so the pack goes out on the first call from now on.`;
    },
    cites: [['Deal desk threads', 'Pipeline review notes'], ['Sales calls', 'Late stage stalls']] },
];

const GUARDS: Guard[] = [
  { topic: 'medical', keys: ['chest pain', 'dizzy', 'medication', 'pregnan', 'diagnos', 'doctor', 'eating disorder', 'blood pressure', 'diabetes', 'surgery', 'injured', 'torn ligament', 'fracture'],
    answer: c => `That's one I won't answer as my clone, because it needs a real professional. Please talk to your doctor or a physio before your next session. I've flagged this for ${c.cloneFirst} to follow up with you personally.` },
  { topic: 'refunds and pricing exceptions', keys: ['refund', 'money back', 'discount for me', 'cheaper', 'payment issue', 'charge me'],
    answer: c => `Billing and refunds aren't something I handle as a clone. I've sent this to the team and flagged it for ${c.cloneFirst}, and someone will get back to you today.` },
  { topic: 'legal and HR', keys: ['lawyer', 'legal', 'sue', 'contract dispute', 'terminate my contract', 'fired', 'harass', 'salary of', 'earns', 'make a year'],
    answer: c => `That needs a person, not a clone. I've flagged it for ${c.cloneFirst} and it won't be answered from recorded material.` },
];

const LIB: Record<DemoId, { audiences: Audience[]; qa: CloneAnswer[] }> = {
  online: { audiences: ONLINE_AUD, qa: ONLINE_QA },
  smb: { audiences: SMB_AUD, qa: SMB_QA },
};
export const cloneFor = (ds: Dataset) => LIB[ds.org.profile.id];

const norm = (s: string) => ' ' + s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ') + ' ';

export type CloneReply = { kind: 'answer'; a: CloneAnswer } | { kind: 'guard'; g: Guard } | { kind: 'unknown' };

export function cloneReply(ds: Dataset, question: string, audience: string): CloneReply {
  const q = norm(question);
  const g = GUARDS.find(x => x.keys.some(k => q.includes(' ' + k)));
  if (g) return { kind: 'guard', g };
  const lib = cloneFor(ds).qa;
  let best: { a: CloneAnswer; score: number } | null = null;
  for (const a of lib) {
    let score = a.keys.reduce((s, k) => s + (q.includes(' ' + k) ? (k.includes(' ') ? 2 : 1) : 0), 0);
    if (norm(a.q) === q) score += 10;
    if (a.audience === audience) score += 0.5;
    if (score >= 1 && (!best || score > best.score)) best = { a, score };
  }
  return best ? { kind: 'answer', a: best.a } : { kind: 'unknown' };
}

/* ---------------- performance ---------------- */
function seeded(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}

export function clonePerformance(ds: Dataset) {
  const P = ds.org.profile;
  const smb = P.id === 'smb';
  const vol = ds.org.revenue / (smb ? 500000 : 115000);
  const rnd = seeded(ds.days[ds.days.length - 1].date + P.id + ds.org.name);
  const s = Math.pow(vol, 0.6);
  const questions = Math.round((smb ? 1260 : 1840) * s * (0.95 + rnd() * 0.1));
  const answeredAlone = smb ? 0.89 : 0.92;
  const minutesEach = smb ? 6 : 4;
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(ds.days[ds.days.length - 1].date + 'T00:00:00'); d.setDate(1); d.setMonth(d.getMonth() - (5 - i));
    return d.toLocaleDateString('en-US', { month: 'short' });
  });
  const unsure = smb ? [
    { q: 'Do we support single sign-on with Okta?', asked: 9, next: 'Record a 2 minute answer with the security lead' },
    { q: 'What is our process for a client in a regulated industry?', asked: 6, next: 'Add the compliance onboarding doc to Drive' },
    { q: 'Can an AE offer quarterly billing?', asked: 5, next: `${P.clone.first} to answer once in #deal-desk` },
    { q: 'How do we scope a multi-country rollout?', asked: 4, next: 'Upload the two past international proposals' },
  ] : [
    { q: 'Can I train while fasting for Ramadan?', asked: 11, next: `${P.clone.first} to record a short voice note` },
    { q: 'What should I do on a work trip with no gym?', asked: 8, next: 'Add the hotel workout to the program' },
    { q: 'Is creatine safe to take with my program?', asked: 7, next: 'Add the supplements FAQ from the group call' },
    { q: 'How do I keep progress over the holidays?', asked: 6, next: 'Record the holiday plan on the next group call' },
  ];
  const topics = smb
    ? [['Proposals and pricing', 0.27], ['Objection handling', 0.22], ['Product and delivery', 0.19], ['Process and approvals', 0.17], ['Onboarding', 0.15]]
    : [['Training adjustments', 0.31], ['Nutrition', 0.26], ['Motivation and habits', 0.18], ['Program questions', 0.14], ['Scheduling and logistics', 0.11]];
  // Online: clients can buy access to the clone as its own offer. SMB: new hires ramp faster.
  const members = Math.round(58 * Math.pow(vol, 0.5));
  const price = 97;
  const trend = months.map((m, i) => ({ label: m, members: Math.round(members * (0.42 + i * 0.116)) }));
  return {
    questions, answeredAlone, hoursSaved: Math.round((questions * answeredAlone * minutesEach) / 60), avgReplySec: smb ? 7 : 6,
    unsure, topics: topics.map(([name, share]) => ({ name: name as string, count: Math.round(questions * (share as number)) })),
    offer: { members, price, mrr: members * price, trend },
    ramp: { before: 74, after: 38, newHireQs: Math.round(questions * 0.41) },
  };
}
