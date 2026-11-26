'use client';
/* The clone's own dashboard from the demo: what it answered, where it was unsure, and what it earns.
   Switch between the info and education business and the B2B services firm. */
import { useState } from 'react';

const VIEWS = {
  info: {
    label: 'Info and education business', who: 'Alex Rivera, Head Coach',
    kpis: [['Questions answered', '1,284', 'this month'], ['Answered without Alex', '91%', '117 sent to Alex'], ['Hours given back', '64', 'about 3 min each'], ['Average reply', '8 sec', 'around the clock']],
    unsure: [['Swapping meals on a vegan plan', 'Record a 2 minute voice note on vegan swaps'], ['Training through a shoulder injury', 'Flagged as medical, Alex replied himself'], ['Pausing the program for a holiday', 'Add the pause policy to the program doc']],
    topics: [['Nutrition', 31], ['Training form', 24], ['Program schedule', 18], ['Mindset', 14], ['Billing', 13]],
    extra: { t: 'Clone access offer', rows: [['Members with clone access', '212'], ['Price', '$49 a month'], ['Monthly revenue from it', '$10,388']] },
  },
  b2b: {
    label: 'B2B services firm', who: 'Dana Brooks, VP of Sales',
    kpis: [['Questions answered', '642', 'this month'], ['Answered without Dana', '88%', '77 sent to Dana'], ['Hours given back', '41', 'about 4 min each'], ['Average reply', '9 sec', 'around the clock']],
    unsure: [['Discounting a multi-year renewal', 'Flagged as a pricing exception, Dana approved'], ['Security questionnaire answers', 'Add last quarter\'s questionnaire to the Brain'], ['Partner referral fees', 'Record the partner terms once']],
    topics: [['Proposals', 29], ['Objections', 23], ['Pricing', 19], ['Process', 16], ['Tools', 13]],
    extra: { t: 'New-hire ramp', rows: [['Days to first deal, before', '74'], ['Days to first deal, with Dana\'s clone', '38'], ['New hires this quarter', '4']] },
  },
};

export function CloneStats() {
  const [v, setV] = useState<'info' | 'b2b'>('info');
  const d = VIEWS[v];
  return (
    <div className="cs">
      <div className="pt-tabs" role="tablist" aria-label="Demo business">
        {(['info', 'b2b'] as const).map(k => <button key={k} role="tab" aria-selected={k === v} className={k === v ? 'on' : ''} onClick={() => setV(k)}>{VIEWS[k].label}</button>)}
      </div>
      <div className="pt-frame">
        <div className="pt-bar"><span className="logo">V</span><b>{d.who.split(',')[0]}&apos;s clone</b><em>{d.who}</em></div>
        <div className="cs-body" key={v}>
          <div className="cs-kpis">{d.kpis.map(([l, n, s], i) => <div key={l} className={i === 0 ? 'hero' : ''}><small>{l}</small><b>{n}</b><span>{s}</span></div>)}</div>
          <div className="cs-grid">
            <div><small className="cs-h">Where the clone was unsure</small><ul className="cs-unsure">{d.unsure.map(([q, fix]) => <li key={q}><b>{q}</b><span>{fix}</span></li>)}</ul></div>
            <div><small className="cs-h">Top topics</small><div className="pt-bars">{d.topics.map(([n, p]) => <div key={n as string}><span>{n}</span><i style={{ width: `${(p as number) * 2.6}%` }} /><em>{p}%</em></div>)}</div></div>
            <div><small className="cs-h">{d.extra.t}</small><dl className="cs-extra">{d.extra.rows.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}</dl></div>
          </div>
        </div>
      </div>
    </div>
  );
}
