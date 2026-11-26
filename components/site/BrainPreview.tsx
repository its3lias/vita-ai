'use client';
/* The hero moment: a working Company Brain. Pick a role, see what that team gets back. */
import { useState } from 'react';
import { useTypewriter } from '@/components/chat';

interface Example {
  role: string;
  who: string;
  q: string;
  a: string;
  steps?: string[];
  cites?: [string, string][];
  locked?: string;
}

const EXAMPLES: Example[] = [
  {
    role: 'Operations', who: 'Maya, Operations',
    q: 'A client is asking for a refund 45 days in. What is our process?',
    a: 'Outside the 30 day window, refunds need sign-off. The steps:',
    steps: ['Log the request in #ops-escalations', 'Offer a pro-rated credit first', 'If they decline, send it to the Head of Ops for approval'],
    cites: [['Refund SOP v3', 'Drive'], ['Ops sync, 12 Mar', 'Call recording'], ['#ops-escalations', 'Slack']],
  },
  {
    role: 'Sales', who: 'Ava, Account exec',
    q: 'What objections came up in our last five lost deals?',
    a: 'Price came up in three, timing in two. The deals that recovered got a payment plan offered on the call, not in a follow-up email.',
    cites: [['Five lost deal calls', 'Call recordings'], ['Deal notes', 'CRM'], ['Pricing guide', 'Drive']],
  },
  {
    role: 'New hires', who: 'Chris, started Monday',
    q: 'How do you want a client proposal structured before it goes out?',
    a: 'Problem in their words first, then the plan, then price with one option, not three. Every proposal gets a second read from a lead before it is sent.',
    cites: [['Proposal training', 'Loom'], ['Past proposals', 'Drive']],
  },
  {
    role: 'Sales', who: 'Ava, Account exec',
    q: 'What was our profit margin last month?',
    a: 'I can\'t share that with the Sales team.',
    locked: 'It comes from the monthly P&L, which only Leadership can see.',
  },
];

export function BrainPreview() {
  const [i, setI] = useState(0);
  const ex = EXAMPLES[i];
  const tw = useTypewriter(ex.a, 2);
  return (
    <div className="bp" aria-label="Example of the Company Brain answering a question">
      <div className="bp-h">
        <b>Company Brain</b>
        <span className="bp-role"><i className={ex.locked ? 'lock' : ''} />{ex.role === 'Sales' && ex.locked ? 'Sales, no finance access' : `Role: ${ex.role}`}</span>
      </div>
      <div className="bp-body" onClick={() => !tw.done && tw.finish()}>
        <div className="bp-q"><small>{ex.who}</small>{ex.q}</div>
        <div className={`bp-a ${ex.locked ? 'locked' : ''}`}>
          <small>Company Brain</small>
          <p>{tw.shown}{!tw.done && <span className="caret" />}</p>
          {tw.done && ex.steps && <ol>{ex.steps.map(s => <li key={s}>{s}</li>)}</ol>}
          {tw.done && ex.locked && <p className="bp-lock">{ex.locked}</p>}
          {tw.done && ex.cites && (
            <div className="bp-src">
              <small>Sources</small>
              {ex.cites.map(([n, t], k) => <div key={n}><span>{k + 1}</span><b>{n}</b><em>{t}</em></div>)}
            </div>
          )}
        </div>
      </div>
      <div className="bp-tabs" role="group" aria-label="Try another question">
        {EXAMPLES.map((e, k) => (
          <button key={k} className={k === i ? 'on' : ''} aria-pressed={k === i} onClick={() => setI(k)}>
            {e.locked ? 'A question Sales can\'t see' : `Ask as ${e.role}`}
          </button>
        ))}
      </div>
    </div>
  );
}
