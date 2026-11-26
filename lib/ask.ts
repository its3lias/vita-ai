import type { Dataset } from './types';
import { aggregate, attributed, periodDays, platformStats, setterPace } from './metrics';
import { money, num, fp, pct, ratio } from './format';

/** Plain-text snapshot of the business for the selected window. Sent to the model as its only source of truth. */
export function buildContext(ds: Dataset, n: number): string {
  const cur = aggregate(ds, periodDays(ds, n)), prev = aggregate(ds, periodDays(ds, n, n));
  const line = (t: { cost: number; lead: number; booked: number; showed: number; closed: number; rev: number; cash: number }) =>
    `cost ${money(t.cost)}, leads ${num(t.lead)}, booked ${num(t.booked)}, showed ${num(t.showed)}, closed ${num(t.closed)}, revenue ${money(t.rev)}, cash ${money(t.cash)}`;
  const L: string[] = [];
  L.push(`Business: ${ds.org.name} (${ds.org.niche}). Window: last ${n} day(s) ending today.`);
  L.push(`TOTAL: ${line(cur.total)}. Show rate ${fp(pct(cur.total.showed, cur.total.booked))}, close rate ${fp(pct(cur.total.closed, cur.total.showed))}.`);
  L.push(`PRIOR ${n} DAY(S): ${line(prev.total)}.`);
  ds.channels.forEach(c => {
    const t = cur.ch[c.id];
    L.push(`CHANNEL ${c.name}: ${c.stages[0]} ${num(t.top)}, ${c.stages[1]} ${num(t.mid)}, ${line(t)}.`);
    c.campaigns.forEach((cp, i) => L.push(`  - ${cp.name} (${cp.src}): ${line(cur.camp[c.id][i])}`));
  });
  const m = platformStats(ds, cur, ds.org.profile.platform);
  L.push(`${ds.org.profile.platform.toUpperCase()}: reported leads ${num(m.reportedLeads)} (CPL ${money(ratio(m.cost, m.reportedLeads))}), verified ${num(m.verifiedLeads)} (CPL ${money(ratio(m.cost, m.verifiedLeads))}); pixel ROAS ${ratio(m.reportedRev, m.cost).toFixed(2)}x vs Stripe-matched ${ratio(m.rev, m.cost).toFixed(2)}x.`);
  const ft = attributed(ds, cur, 'first');
  L.push('FIRST-TOUCH REVENUE: ' + ds.channels.map(c => `${c.name} ${money(ft[c.id].rev)}`).join(', '));
  ds.reps.forEach(r => {
    const x = cur.reps[r.id];
    L.push(r.role === 'setter'
      ? `SETTER ${r.name}: dials ${num(x.dials)}, DMs ${num(x.dms)}, connects ${num(x.connects)}, conversations ${num(x.conversations)}, appointments set ${num(x.booked)} (${(x.booked / cur.n).toFixed(1)}/day, target ${r.target}/day), showed ${num(x.showed)}, closes from their bookings ${num(x.closed)}, cash ${money(x.cash)}`
      : `CLOSER ${r.name}: calls on calendar ${num(x.booked)}, taken ${num(x.showed)}, no-shows ${num(x.noShows)}, offers ${num(x.offers)}, closes ${num(x.closed)}, close rate ${fp(pct(x.closed, x.showed))}, revenue ${money(x.rev)}, cash ${money(x.cash)}`);
  });
  L.push(`Self-booked calls from funnels: ${num(cur.selfBooked)}.`);
  return L.join('\n');
}

const per = (n: number) => (n === 1 ? 'today' : n === 7 ? 'this week' : n === 30 ? 'in the last 30 days' : n === 90 ? 'this quarter' : n === 365 ? 'over the last 12 months' : `in the last ${n} days`);
const first = (name: string) => name.split(' ')[0];
const x1 = (v: number) => v.toFixed(1) + 'x';

/** Rule-based answer used when no model key is configured or the call fails. Runs in the browser on the same data the screen shows. */
export function fallbackAnswer(ds: Dataset, n: number, question: string): string {
  const q = ' ' + question.toLowerCase().replace(/[^a-z0-9%$ ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const has = (...words: string[]) => words.some(w => q.includes(' ' + w));
  const cur = aggregate(ds, periodDays(ds, n)), prev = aggregate(ds, periodDays(ds, n, n));
  const T = cur.total, att = attributed(ds, cur, 'last');
  const P = per(n);
  const L = ds.org.profile, LB = L.labels;
  const setterWord = LB.setter.toLowerCase(), closerWord = LB.closer.toLowerCase();
  const isSetterQ = () => has('setter', 'sdr', 'sdrs', 'appointment setter', 'booker');
  const isCloserQ = () => has('closer', 'closing team', 'account exec', 'ae ', 'aes', 'rep who closes');
  const showRate = pct(T.showed, T.booked), closeRate = pct(T.closed, T.showed), avgDeal = ratio(T.rev, T.closed) || 3000;
  const setters = ds.reps.filter(r => r.role === 'setter');
  const closers = ds.reps.filter(r => r.role === 'closer');
  const perDay = (id: string) => cur.reps[id].booked / cur.n;
  const cRate = (id: string) => pct(cur.reps[id].closed, cur.reps[id].showed);
  const bestCloser = [...closers].sort((a, b) => cur.reps[b.id].cash - cur.reps[a.id].cash)[0];
  const worstCloser = [...closers].sort((a, b) => cRate(a.id) - cRate(b.id))[0];
  const lowSetter = [...setters].sort((a, b) => perDay(a.id) - perDay(b.id))[0];
  const topSetter = [...setters].sort((a, b) => perDay(b.id) - perDay(a.id))[0];

  // Campaigns with real spend in this window
  const camps = ds.channels.flatMap(c => c.campaigns.map((cp, i) => ({ c, cp, t: cur.camp[c.id][i] })))
    .filter(x => x.t.cost > 0 && x.t.cost >= T.cost * 0.04);
  const bestCamp = [...camps].filter(x => x.t.closed).sort((a, b) => ratio(b.t.cash, b.t.cost) - ratio(a.t.cash, a.t.cost))[0];
  const worstCamp = [...camps].sort((a, b) => (a.t.closed ? a.t.cost / a.t.closed : a.t.cost * 1e6) - (b.t.closed ? b.t.cost / b.t.closed : b.t.cost * 1e6)).pop();

  const repLine = (id: string) => {
    const r = ds.reps.find(x => x.id === id)!, x = cur.reps[id];
    if (r.role === 'setter') {
      const pd = perDay(id), gap = pd < r.target;
      const peers = setters.filter(s => s.id !== id).map(s => `${first(s.name)} is at ${perDay(s.id).toFixed(1)}`).join(' and ');
      const pace = setterPace(ds, id);
      return `${r.name} logged ${num(x.dials)} dials and ${num(x.dms)} ${LB.dms === 'DMs' ? 'DMs' : LB.dms.toLowerCase()} and set ${num(x.booked)} appointments ${P}, ${pd.toFixed(1)} a day against a target of ${r.target}${gap ? `, which is ${fp(100 - (pd / r.target) * 100)} below target` : ', so on track'}. ${peers} for comparison. ${x.closed ? `${num(x.closed)} of ${first(r.name)}'s bookings closed for ${money(x.cash)} cash.` : `None of ${first(r.name)}'s bookings have closed yet ${P}.`}${pace.goal ? ` This month ${first(r.name)} has collected ${money(pace.cash.done)} of a ${money(pace.goal)} target with ${pace.daysLeft} days left${pace.cash.remaining ? `, so ${money(pace.cash.perDay)} a day is needed from here` : ', target hit'}.` : ''}${gap ? ` Each dial has been worth about ${money(pace.cols[0].worth)}, so dial volume is the fastest lever.` : ''}`;
    }
    const better = id === bestCloser.id;
    const other = better ? [...closers].filter(c => c.id !== id).sort((a, b) => cRate(b.id) - cRate(a.id))[0] : bestCloser;
    return `${r.name} took ${num(x.showed)} calls and closed ${num(x.closed)}, a ${fp(cRate(id))} close rate, collecting ${money(x.cash)} ${P}. ${first(other.name)} is at ${fp(cRate(other.id))}.${better ? ` ${first(r.name)} is your best ${closerWord}, so give ${first(r.name)} the highest intent calls first.` : ` Have ${first(r.name)} review ${first(other.name)}'s recorded calls, starting with how the offer is presented.`}`;
  };

  // 1. What to fix first: rank leaks by the monthly cash they cost
  if (has('fix', 'first thing', 'start with', 'priorit', 'biggest', 'focus', 'improve', 'problem', 'leak', 'what should i', 'where am i losing', 'bottleneck')) {
    const m30 = 30 / Math.max(1, cur.n);
    const leaks: { v: number; text: string }[] = [];
    const missing = Math.max(0, lowSetter.target - perDay(lowSetter.id)) * cur.n;
    if (missing > 0) leaks.push({ v: missing * (showRate / 100) * (closeRate / 100) * avgDeal * m30,
      text: `${lowSetter.name} is booking ${perDay(lowSetter.id).toFixed(1)} calls a day against a target of ${lowSetter.target}. Closing that gap adds about ${num(missing * m30)} booked calls a month` });
    if (showRate < 75 && T.booked) {
      const extra = T.booked * (0.75 - showRate / 100);
      leaks.push({ v: extra * (closeRate / 100) * avgDeal * m30, text: `Show rate is ${fp(showRate)}. Getting it to 75% puts about ${num(extra * m30)} more prospects on calls each month` });
    }
    const gap = (cRate(bestCloser.id) - cRate(worstCloser.id)) / 100;
    if (worstCloser.id !== bestCloser.id && gap > 0.04) {
      const extra = cur.reps[worstCloser.id].showed * gap / 2;
      leaks.push({ v: extra * avgDeal * m30, text: `${worstCloser.name} closes ${fp(cRate(worstCloser.id))} against ${first(bestCloser.name)}'s ${fp(cRate(bestCloser.id))}. Closing half that gap is about ${num(extra * m30)} more deals a month` });
    }
    if (worstCamp && (!worstCamp.t.closed || worstCamp.t.cost / worstCamp.t.closed > 2 * ratio(T.cost, T.closed)))
      leaks.push({ v: worstCamp.t.cost * 0.5 * m30, text: `${worstCamp.cp.name} costs ${worstCamp.t.closed ? money(worstCamp.t.cost / worstCamp.t.closed) + ' per close' : money(worstCamp.t.cost) + ' with no closes'}, the worst of any campaign` });
    leaks.sort((a, b) => b.v - a.v);
    if (!leaks.length) return `Nothing is badly broken ${P}. Show rate is ${fp(showRate)}, close rate is ${fp(closeRate)} and every ${setterWord} is at or near target. Put more budget behind ${bestCamp ? bestCamp.cp.name : 'your best campaign'}.`;
    return `Fix this first: ${leaks[0].text}, worth roughly ${money(leaks[0].v, true)} in revenue a month.${leaks[1] ? ` After that: ${leaks[1].text.charAt(0).toLowerCase() + leaks[1].text.slice(1)}.` : ''}`;
  }

  // 2. A specific rep by first name
  const rep = ds.reps.find(r => has(first(r.name).toLowerCase()) || q.includes(r.name.toLowerCase()));
  if (rep) return repLine(rep.id);

  // 3. Team questions
  if (isCloserQ() && has('best', 'top', 'who', 'strongest', 'leading', 'mvp'))
    return repLine(bestCloser.id);
  if (isCloserQ() && has('worst', 'weak', 'struggl', 'behind', 'bottom')) return repLine(worstCloser.id);
  if (isSetterQ() && has('best', 'top', 'strongest')) return repLine(topSetter.id);
  if (isSetterQ() || has('behind', 'below target', 'under target', 'missing target', 'below', 'booking')) {
    const ok = setters.filter(r => r.id !== lowSetter.id).map(r => `${first(r.name)} is at ${perDay(r.id).toFixed(1)}`).join(', ');
    return `${lowSetter.name} is the ${setterWord} behind: ${perDay(lowSetter.id).toFixed(1)} booked calls a day against a target of ${lowSetter.target}, from ${num(cur.reps[lowSetter.id].dials)} dials ${P}. ${ok}. Open ${first(lowSetter.name)}'s page to see which days the bookings drop off.`;
  }
  if (has('team', 'rep ', 'reps', 'who ', 'sales team')) {
    const bc = cur.reps[bestCloser.id];
    return `${bestCloser.name} is your top ${closerWord} with ${money(bc.cash)} collected from ${num(bc.closed)} closes, a ${fp(cRate(bestCloser.id))} close rate. On the setting side, ${lowSetter.name} is behind at ${perDay(lowSetter.id).toFixed(1)} booked calls a day against a target of ${lowSetter.target}, while ${first(topSetter.name)} is at ${perDay(topSetter.id).toFixed(1)}.`;
  }

  // 4. Cash vs revenue
  if ((has('cash') && has('revenue', 'contract', 'sales', 'vs', 'versus', 'difference', 'gap')) || has('collected', 'collections', 'outstanding', 'payment plan', 'installment')) {
    const share = pct(T.cash, T.rev);
    return `You contracted ${money(T.rev)} in new revenue ${P} and collected ${money(T.cash)} in cash, ${fp(share)} of contracted. The difference is payment plans: most deals pay a deposit up front and the rest over the next 60 days, and those installments show up as cash in later weeks. Cash is matched to ${L.payments}, so this is money that actually landed.`;
  }

  // 5. Simple counts
  if (has('how many') && has('close', 'closes', 'deal', 'deals', 'sale', 'sales', 'booked', 'calls', 'leads', 'meetings')) {
    return `${P.charAt(0).toUpperCase() + P.slice(1)}: ${num(T.lead)} leads, ${num(T.booked)} booked calls, ${num(T.showed)} taken and ${num(T.closed)} closes worth ${money(T.rev)} in contracted revenue, with ${money(T.cash)} collected.`;
  }

  // 6. Show rate and close rate
  if (has('show', 'no show', 'noshow', 'attendance')) {
    const ps = pct(prev.total.showed, prev.total.booked);
    return `Show rate is ${fp(showRate)} ${P}: ${num(T.showed)} of ${num(T.booked)} booked calls showed${ps ? `, ${showRate >= ps ? 'up' : 'down'} from ${fp(ps)} the period before` : ''}. ${num(T.booked - T.showed)} calls were no-shows. ${showRate < 75 ? 'Add a same-day text reminder and a short pre-call video to push it past 75%.' : 'That is healthy, keep the current confirmation sequence.'}`;
  }
  if (has('close rate', 'closing rate', 'conversion', 'closing')) {
    return `Close rate is ${fp(closeRate)} of calls taken ${P}, ${num(T.closed)} closes from ${num(T.showed)} calls. ${bestCloser.name} closes ${fp(cRate(bestCloser.id))} and ${worstCloser.name} closes ${fp(cRate(worstCloser.id))}, so most of the upside is in coaching ${first(worstCloser.name)}.`;
  }

  // 6. Best and worst campaign
  if (has('campaign', 'creative', 'ad set', 'sequence') || (has('ad ', 'ads') && has('best', 'worst', 'top', 'losing', 'cut', 'kill', 'winning'))) {
    const wantWorst = has('worst', 'losing', 'cut', 'kill', 'bad', 'weak', 'lowest', 'underperform');
    if (wantWorst && worstCamp) {
      const t = worstCamp.t;
      return `${worstCamp.cp.name} (${worstCamp.c.name}) is the weakest campaign ${P}: ${money(t.cost)} spent, ${num(t.lead)} ${worstCamp.c.stages[2].toLowerCase()} and ${t.closed ? `${num(t.closed)} ${t.closed === 1 ? 'close' : 'closes'}, ${money(t.cost / t.closed)} per close` : 'no closes'}. ${worstCamp.c.id === 'calls' ? 'Rework the opener or retire the list' : worstCamp.c.id === 'coldemail' || worstCamp.c.id === 'email' ? 'Rewrite the sequence or pause it' : 'Refresh the creative or cut it'} and move the budget to ${bestCamp ? bestCamp.cp.name : 'your best campaign'}.`;
    }
    if (bestCamp) {
      const t = bestCamp.t;
      return `${bestCamp.cp.name} (${bestCamp.c.name}) is your best campaign ${P}: ${money(t.cash)} cash collected on ${money(t.cost)} of spend, a ${x1(ratio(t.cash, t.cost))} cash return from ${num(t.closed)} ${t.closed === 1 ? 'close' : 'closes'}. ${worstCamp && worstCamp !== bestCamp ? `The weakest is ${worstCamp.cp.name}.` : ''}`.trim();
    }
  }

  // 7. The ad platform: reported vs verified
  if (has(L.platform.toLowerCase(), 'meta', 'facebook', 'fb', 'linkedin', 'cpl', 'cost per lead', 'over report', 'overreport', 'pixel', 'roas', 'reported')) {
    const m = platformStats(ds, cur, L.platform);
    return `${L.platform} reports ${num(m.reportedLeads)} leads at ${money(ratio(m.cost, m.reportedLeads))} each ${P}. After removing duplicates and junk, ${num(m.verifiedLeads)} were real leads, so ${L.platform} is over-reporting by ${pct(m.reportedLeads - m.verifiedLeads, m.verifiedLeads).toFixed(0)}% and your true cost per lead is ${money(ratio(m.cost, m.verifiedLeads))}. ${L.payments}-matched ROAS is ${ratio(m.rev, m.cost).toFixed(2)}x, not the ${ratio(m.reportedRev, m.cost).toFixed(2)}x ${L.platform} shows.`;
  }

  // 8. A channel, with everyday names for each
  const ALIASES: [string, string[]][] = L.id === 'smb' ? [
    ['dms', ['referral', 'partner', 'intro']],
    ['email', ['inbound', 'seo', 'organic', 'webinar', 'content', 'website']],
    ['coldemail', ['outbound', 'cold email', 'email', 'sequence', 'apollo']],
    ['ads', ['paid', 'ads', 'ad ', 'linkedin', 'google', 'search', 'advertising']],
    ['calls', ['cold call', 'calls', 'calling', 'dial', 'phone', 'salesloft']],
  ] : [
    ['coldemail', ['cold email', 'instantly', 'outbound email', 'cold outreach']],
    ['ads', ['paid', 'ads', 'ad ', 'tiktok', 'advertising', 'media buy']],
    ['calls', ['cold call', 'calls', 'calling', 'dial', 'phone', 'close crm']],
    ['dms', ['dm', 'dms', 'instagram', 'ig ', 'organic', 'social', 'direct message']],
    ['email', ['email', 'newsletter', 'nurture', 'broadcast', 'list']],
  ];
  const hit = ALIASES.find(([, words]) => has(...words));
  const c = hit ? ds.channels.find(x => x.id === hit[0]) : undefined;
  if (c) {
    const t = cur.ch[c.id], p = prev.ch[c.id];
    const delta = p.cash ? ` Cash is ${t.cash >= p.cash ? 'up' : 'down'} ${Math.abs(pct(t.cash - p.cash, p.cash)).toFixed(0)}% on the period before.` : '';
    return `${c.name} produced ${num(t.lead)} ${c.stages[2].toLowerCase()}, ${num(t.booked)} booked calls and ${num(t.closed)} ${t.closed === 1 ? 'close' : 'closes'} ${P}, for ${money(t.cash)} cash collected${t.cost ? ` on ${money(t.cost)} of ${c.costLabel.toLowerCase()}, a ${x1(ratio(t.cash, t.cost))} cash return` : ' at no direct cost'}.${delta} That is ${fp(pct(att[c.id].rev, T.rev))} of all revenue.`;
  }

  // 9. Budget
  if (has('budget', 'spend more', 'scale', 'invest', 'more money', 'double down')) {
    const paid = ds.channels.filter(x => cur.ch[x.id].cost > T.cost * 0.05).sort((a, b) => ratio(cur.ch[b.id].cash, cur.ch[b.id].cost) - ratio(cur.ch[a.id].cash, cur.ch[a.id].cost));
    const b = paid[0];
    if (b) return `${b.name} returns the most cash per dollar ${P}: ${x1(ratio(cur.ch[b.id].cash, cur.ch[b.id].cost))} on ${money(cur.ch[b.id].cost)}. ${bestCamp ? `Inside that, ${bestCamp.cp.name} is the campaign to scale first.` : ''} Add budget in steps of about 20% and watch cost per booked call.`.replace('  ', ' ').trim();
  }

  // 10. Default: where revenue came from
  const by = [...ds.channels].sort((a, b) => att[b.id].rev - att[a.id].rev);
  return `${by[0].name} drove the most revenue at ${money(att[by[0].id].rev)} (${fp(pct(att[by[0].id].rev, T.rev))} of the total), followed by ${by[1].name} at ${money(att[by[1].id].rev)}. Across all channels you contracted ${money(T.rev)} and collected ${money(T.cash)} cash ${P}, with a ${fp(showRate)} show rate and a ${fp(closeRate)} close rate.`;
}
