'use client';
/* Each department gets its own assistant. Shows what each one answers, from where, and what it never sees. */
import { useState } from 'react';

const ROLES = [
  { id: 'Sales', qs: ['What objections came up in our last five lost deals and how did we respond?', 'Draft a follow-up for this prospect using our pricing guide and yesterday\'s call notes'], from: ['Sales call recordings', 'Deal notes', 'Pricing guide'], never: ['Payroll', 'P&L', 'Client health notes'] },
  { id: 'Operations', qs: ['A client is asking for a refund 45 days in. What is our process?', 'Who signs off on a vendor over $5K?'], from: ['SOPs', 'Ops call recordings', '#ops-escalations'], never: ['Comp plans', 'Deal notes'] },
  { id: 'Customer support', qs: ['How do we handle a chargeback?', 'What do I say when a client misses two check-ins?'], from: ['Support SOPs', 'Past tickets', 'Program docs'], never: ['Pricing exceptions', 'Financials'] },
  { id: 'New hires', qs: ['What should I do in my first week here?', 'How do you want a client proposal structured before it goes out?'], from: ['Team trainings', 'Onboarding docs', 'Past proposals'], never: ['Anything marked for one team only'] },
  { id: 'Leadership', qs: ['What was our profit margin last month?', 'Which rep is furthest behind on target this month?'], from: ['Everything, with each answer\'s source'], never: [] as string[] },
];

export function RoleTabs() {
  const [id, setId] = useState(ROLES[0].id);
  const r = ROLES.find(x => x.id === id)!;
  return (
    <div className="rt">
      <div className="rt-tabs" role="tablist" aria-label="Departments">
        {ROLES.map(x => <button key={x.id} role="tab" aria-selected={x.id === id} className={x.id === id ? 'on' : ''} onClick={() => setId(x.id)}>{x.id}</button>)}
      </div>
      <div className="rt-panel" role="tabpanel">
        <div className="rt-qs">
          <small>{r.id} asks</small>
          {r.qs.map(q => <p key={q}>{q}</p>)}
        </div>
        <dl className="rt-meta">
          <dt>Sees</dt><dd>{r.id === 'Leadership' ? 'Everything' : `${r.id} data only`}</dd>
          <dt>Answers from</dt><dd>{r.from.join(', ')}</dd>
          <dt>Never sees</dt><dd>{r.never.length ? r.never.join(', ') : 'No limits, it can open every source'}</dd>
        </dl>
      </div>
    </div>
  );
}
