'use client';
/* Use cases: a live feed of questions from across a company (the hero loop),
   and an explorer where each team's questions open into the answer they get. */
import { useEffect, useState } from 'react';

export const TEAMS = [
  {
    id: 'Sales', sees: 'Sales data only', never: 'Payroll, the P&L, client health notes',
    qs: [
      { q: 'What objections came up in our last five lost deals?', a: 'Price in three, timing in two. The two deals that came back were offered the payment plan on the call, not in a follow-up email.', from: 'Lost deal calls, deal notes' },
      { q: 'Draft a follow-up using the pricing guide and yesterday\'s call notes', a: 'A three-paragraph follow-up that restates their goal in their words, the plan you discussed, and the payment plan from section 3 of the pricing guide.', from: 'Pricing guide, call notes' },
      { q: 'Which opener is working best on cold calls right now?', a: 'Leading with the result a similar client got is booking more follow-ups than the product pitch on this month\'s calls. The three best calls are attached.', from: 'Call recordings, CRM' },
    ],
  },
  {
    id: 'Operations', sees: 'Operations data only', never: 'Comp plans, deal notes',
    qs: [
      { q: 'A client wants a refund 45 days in. What is our process?', a: 'Outside 30 days a refund needs sign-off: log it in #ops-escalations, offer a pro-rated credit first, then send it to the Head of Ops.', from: 'Refund SOP v3, ops sync' },
      { q: 'What are the steps to onboard a new client?', a: 'Welcome email and kickoff booking on day one, intake form before the call, access granted after kickoff, first check-in on day seven.', from: 'Onboarding SOP' },
      { q: 'Who signs off on a new vendor?', a: 'The Head of Ops approves vendors under the monthly limit; anything above it goes to leadership with two quotes.', from: 'Vendor policy' },
    ],
  },
  {
    id: 'Support', sees: 'Support data only', never: 'Pricing exceptions, financials',
    qs: [
      { q: 'How do we handle a chargeback?', a: 'Pause the next billing, reply within the hour with the refund policy, and add finance and the Head of Ops to the thread.', from: 'Chargeback SOP' },
      { q: 'A client missed two check-ins. What do we do?', a: 'Send the re-engagement voice note from the coach, then book a 15 minute reset call. Flag them in the CRM as at risk.', from: 'Client success SOP' },
      { q: 'Where do I find the cancellation policy to send a client?', a: 'Section 2 of the terms, which also covers pausing instead of cancelling. Send the pause option first.', from: 'Client terms' },
    ],
  },
  {
    id: 'New hires', sees: 'Training and shared docs', never: 'Anything marked for one team only',
    qs: [
      { q: 'What should I do in my first week here?', a: 'Shadow three sales calls, finish the product trainings in Loom, and book a 20 minute intro with each team lead.', from: 'Onboarding docs, team trainings' },
      { q: 'How do you want a proposal structured before it goes out?', a: 'Their problem in their words first, then the plan, then one price. A lead reads every proposal before it is sent.', from: 'Proposal training, past proposals' },
      { q: 'Who do I go to when something goes wrong with a client?', a: 'Your team lead first. If it involves money or a contract, the Head of Ops, in #ops-escalations so it is logged.', from: 'Team handbook' },
    ],
  },
  {
    id: 'Leadership', sees: 'Everything, with sources', never: 'No limits',
    qs: [
      { q: 'What was our profit margin last month?', a: 'Pulled from the monthly P&L: revenue, costs and margin for the month, with the three biggest cost changes against the month before.', from: 'Monthly P&L' },
      { q: 'Which rep is furthest behind on target this month?', a: 'Read live from the CRM: each rep\'s month to date against their target, with what they need per day to close the gap.', from: 'CRM, live' },
      { q: 'What do clients complain about most this quarter?', a: 'Grouped from support tickets and check-in notes, with the count for each theme and the calls where it came up.', from: 'Tickets, check-in notes' },
    ],
  },
];

const FEED = TEAMS.flatMap(t => t.qs.map(q => ({ team: t.id, q: q.q }))).filter((_, i) => i % 3 !== 2);

export function QuestionFeed() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI(n => (n + 1) % FEED.length), 3200);
    return () => clearInterval(t);
  }, [paused]);
  const rows = [0, 1, 2, 3, 4].map(k => FEED[(i + k) % FEED.length]);
  return (
    <div className="qf">
      <div className="qf-h"><b>Asked across the company</b><button className="qf-pause" onClick={() => setPaused(p => !p)} aria-pressed={paused}>{paused ? 'Play' : 'Pause'}</button></div>
      <ul className="qf-list" key={i} aria-live="off">
        {rows.map((r, k) => <li key={`${i}-${k}`} className={k === 0 ? 'new' : ''}><span className="qf-team">{r.team}</span><span>{r.q}</span><span className="qf-ok">Answered</span></li>)}
      </ul>
    </div>
  );
}

export function TeamExplorer() {
  const [t, setT] = useState(0);
  const [open, setOpen] = useState(0);
  const team = TEAMS[t];
  return (
    <div className="tx">
      <div className="tx-tabs" role="tablist" aria-label="Teams">
        {TEAMS.map((x, k) => <button key={x.id} role="tab" aria-selected={k === t} className={k === t ? 'on' : ''} onClick={() => { setT(k); setOpen(0); }}>{x.id}</button>)}
      </div>
      <div className="tx-body" role="tabpanel">
        <div className="tx-qs">
          {team.qs.map((q, k) => (
            <div key={q.q} className={`tx-q ${k === open ? 'open' : ''}`}>
              <button aria-expanded={k === open} onClick={() => setOpen(k)}>{q.q}</button>
              <div className="tx-a" hidden={k !== open}><p>{q.a}</p><small>From {q.from}</small></div>
            </div>
          ))}
        </div>
        <dl className="tx-meta">
          <dt>{team.id} assistant sees</dt><dd>{team.sees}</dd>
          <dt>Never sees</dt><dd>{team.never}</dd>
        </dl>
      </div>
    </div>
  );
}
