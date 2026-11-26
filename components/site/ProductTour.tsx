'use client';
/* A tour of the workspace: each tab is a small working copy of a screen from the demo,
   with the same sample business. Pick a tab; most screens answer a click. */
import { useState } from 'react';

type TabId = 'agents' | 'pipeline' | 'inbox' | 'dialer' | 'tracking' | 'calendar' | 'knowledge';

const LABEL: Record<TabId, string> = {
  agents: 'AI team', pipeline: 'Pipeline', inbox: 'Conversations', dialer: 'Power dialer',
  tracking: 'Tracking', calendar: 'Calendars', knowledge: 'Knowledge library',
};
const LINE: Record<TabId, string> = {
  agents: 'Seven agents do the follow-up, scoring and reporting, and ask before anything they can\'t undo.',
  pipeline: 'Every lead, call and deal in one board, ranked by a live lead score.',
  inbox: 'SMS, email, calls and DMs in one inbox, with a reply drafted from your own scripts.',
  dialer: 'Calls the hottest leads first. AI mode writes the opener from the lead\'s history.',
  tracking: 'Cash, revenue and every rep\'s numbers, matched to what the ad platforms claim.',
  calendar: 'Every call on every calendar. Show-Rate confirms them 24 hours and 1 hour before.',
  knowledge: 'Everything the Brain is trained on, who can see it, and what is indexing now.',
};
const LINK: Record<TabId, string> = {
  agents: 'the AI team', pipeline: 'the pipeline', inbox: 'conversations', dialer: 'the dialer', tracking: 'tracking', calendar: 'calendars', knowledge: 'the knowledge library',
};
const DEMO: Record<TabId, string> = {
  agents: '/agents', pipeline: '/crm', inbox: '/inbox', dialer: '/dialer', tracking: '/dashboard', calendar: '/calendar', knowledge: '/knowledge',
};

function Agents() {
  const [done, setDone] = useState<null | 'ok' | 'no'>(null);
  const team = [
    ['Lead Scorer', 'Scored 14 new leads, routed 3 hot ones to Marcus'],
    ['Speed-to-Lead', 'Texted every new lead in under a minute'],
    ['Show-Rate', 'Confirmed 18 of 19 calls for tomorrow'],
    ['Pipeline Keeper', 'Moved 6 deals from call transcripts'],
    ['Call Coach', 'Reviewed 9 calls, flagged 2 missed payment plans'],
  ];
  return (
    <div className="pt-agents">
      <ul className="pt-feed">{team.map(([n, d]) => <li key={n}><span className="pt-ag">{n.split(/[\s-]/).map(w => w[0]).join('').slice(0, 2).toUpperCase()}</span><div><b>{n}</b><span>{d}</span></div><i>today</i></li>)}</ul>
      <div className={`pt-approve ${done || ''}`}>
        <small>Waiting on you</small>
        <b>Pipeline Keeper wants to close out 15 stale deals</b>
        <p>No reply in 30 days. It will mark them lost and add them to the 90 day re-engagement sequence.</p>
        {done ? <p className="pt-done">{done === 'ok' ? 'Approved. 15 deals closed out and queued for re-engagement.' : 'Declined. The deals stay open.'}</p>
          : <div className="pt-btns"><button onClick={() => setDone('no')}>Decline</button><button className="pri" onClick={() => setDone('ok')}>Approve</button></div>}
      </div>
    </div>
  );
}

function Pipeline() {
  const cols: [string, [string, string, number, string][]][] = [
    ['New lead', [['Marco Ortega', 'Paid Ads', 55, '$3,300'], ['Alexis Fischer', 'Cold Email', 49, '$2,400']]],
    ['Call booked', [['Sam Quinn', 'DMs', 72, '$3,000'], ['Chris Vale', 'Paid Ads', 64, '$4,500']]],
    ['Proposal', [['Dana Wright', 'Referral', 88, '$4,500'], ['Lee Park', 'Cold Calls', 61, '$3,000']]],
    ['Won', [['Rita Gomez', 'Paid Ads', 94, '$4,500']]],
  ];
  const [pick, setPick] = useState('Dana Wright');
  return (
    <div className="pt-kan">
      {cols.map(([c, deals]) => (
        <div key={c} className="pt-col"><small>{c} <em>{deals.length}</em></small>
          {deals.map(([n, src, s, v]) => (
            <button key={n} className={`pt-deal ${pick === n ? 'on' : ''}`} onClick={() => setPick(n)}>
              <b>{n}</b><span>{src}</span><span className="pt-row"><i className={s >= 70 ? 'hot' : ''}>{s}</i>{v}</span>
            </button>
          ))}
        </div>
      ))}
      <div className="pt-side"><small>Lead score</small><b>{pick}</b><p>Score rises with replies, a booked call and a matching budget. Above 70 is routed to a closer the same day.</p></div>
    </div>
  );
}

function Inbox() {
  const [sent, setSent] = useState(false);
  return (
    <div className="pt-inbox">
      <ul className="pt-threads">
        {[['Sam Quinn', 'SMS', 'Can we move my call to Thursday?'], ['Dana Wright', 'Email', 'Sending the proposal to my partner'], ['Lee Park', 'Call', 'Missed call, 0:00'], ['Alexis Fischer', 'DM', 'What does the program include?']].map(([n, ch, m], i) => (
          <li key={n} className={i === 0 ? 'on' : ''}><b>{n}</b><span><em>{ch}</em>{m}</span></li>
        ))}
      </ul>
      <div className="pt-thread">
        <div className="pt-bub in">Can we move my call to Thursday? Something came up.</div>
        {sent && <div className="pt-bub out">No problem, Sam. Thursday at 2:30 works for Ava. I&apos;ve moved it and you&apos;ll get a reminder an hour before.</div>}
        {!sent && <div className="pt-draft"><small>Drafted by Speed-to-Lead from your rebooking script</small><p>No problem, Sam. Thursday at 2:30 works for Ava. I&apos;ve moved it and you&apos;ll get a reminder an hour before.</p><button className="pri" onClick={() => setSent(true)}>Send by SMS</button></div>}
      </div>
    </div>
  );
}

function Dialer() {
  const [ai, setAi] = useState(true);
  const q = [['Dana Wright', 88, 'Proposal sent, no reply in 4 days'], ['Sam Quinn', 72, 'Booked, asked to reschedule'], ['Chris Vale', 64, 'Watched the VSL twice'], ['Lee Park', 61, 'Missed call yesterday']];
  return (
    <div className="pt-dial">
      <div className="pt-dial-h"><b>Queue, hottest first</b><label className="pt-tog"><input type="checkbox" checked={ai} onChange={e => setAi(e.target.checked)} /><span />AI mode</label></div>
      <ol>{q.map(([n, s, why], i) => <li key={n as string} className={i === 0 ? 'on' : ''}><i>{s}</i><b>{n}</b><span>{why}</span></li>)}</ol>
      <div className="pt-script"><small>{ai ? 'Opener written from Dana\'s history' : 'Your standard opener'}</small><p>{ai ? '“Dana, you said on our call the timing had to work around your launch. Did your partner get a chance to look at the payment plan?”' : '“Hi, it\'s Ava from Northline. Is now still a good time to talk?”'}</p></div>
    </div>
  );
}

function Tracking() {
  const ch = [['Paid Ads', 37], ['DMs and organic', 22], ['Cold Email', 15], ['Cold Calls', 14], ['Email', 12]];
  return (
    <div className="pt-track">
      <div className="pt-kpis"><div className="hero"><small>Cash collected</small><b>$1.15M</b><span>+11.7% vs prior year</span></div><div><small>Cost per close</small><b>$558</b><span>-4.7% vs prior year</span></div></div>
      <div className="pt-bars"><small>Where revenue came from</small>{ch.map(([n, p]) => <div key={n as string}><span>{n}</span><i style={{ width: `${(p as number) * 2.4}%` }} /><em>{p}%</em></div>)}</div>
      <div className="pt-gap"><small>Meta says 41 leads this week. Your CRM shows 29.</small><p>Vita counts the leads that are real contacts, so cost per lead is about 40% higher than Ads Manager reports.</p></div>
    </div>
  );
}

function Calendar() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const ev: Record<string, [string, string, string][]> = { Mon: [['9:00', 'Marco O.', 'Showed']], Tue: [['11:30', 'Dana W.', 'Closed'], ['2:00', 'Lee P.', 'No show']], Wed: [['10:00', 'Chris V.', 'Confirmed']], Thu: [['2:30', 'Sam Q.', 'Booked by you']], Fri: [['9:30', 'Alexis F.', 'Reminder sent']] };
  return (
    <div className="pt-cal">
      {days.map(d => <div key={d} className="pt-day"><small>{d}</small>{(ev[d] || []).map(([t, n, s]) => <div key={n} className={`pt-ev s-${s.replace(/\s/g, '').toLowerCase()}`}><b>{t} {n}</b><span>{s}</span></div>)}</div>)}
    </div>
  );
}

function Knowledge() {
  const rows = [['Sales call recordings', 'Fathom', '640 calls', 'Sales, Leadership', true], ['Client check-ins and voice notes', 'Instagram, Voxer', '1,204 threads', 'Coaching, Leadership', true], ['12 week program', 'Kajabi', '48 lessons', 'Everyone but Sales', false], ['Refund and cancellation SOP', 'Drive', '4 docs', 'Sales, Support, Leadership', false], ['Monthly P&L', 'Sheets', '14 sheets', 'Leadership only', false]];
  return (
    <table className="pt-kn"><thead><tr><th>Source</th><th>Items</th><th>Who can see it</th><th>Status</th></tr></thead>
      <tbody>{rows.map(([n, w, c, r, idx]) => <tr key={n as string}><td><b>{n}</b><span>{w}</span></td><td>{c}</td><td>{r}</td><td className={idx ? 'idx' : 'ok'}>{idx ? 'Indexing' : 'Up to date'}</td></tr>)}</tbody>
    </table>
  );
}

const VIEW: Record<TabId, () => JSX.Element> = { agents: Agents, pipeline: Pipeline, inbox: Inbox, dialer: Dialer, tracking: Tracking, calendar: Calendar, knowledge: Knowledge };

export function ProductTour({ tabs = ['agents', 'pipeline', 'inbox', 'dialer', 'tracking', 'calendar', 'knowledge'] }: { tabs?: TabId[] }) {
  const [t, setT] = useState<TabId>(tabs[0]);
  const View = VIEW[t];
  return (
    <div className="pt">
      <div className="pt-tabs" role="tablist" aria-label="Inside the workspace">
        {tabs.map(id => <button key={id} role="tab" aria-selected={id === t} className={id === t ? 'on' : ''} onClick={() => setT(id)}>{LABEL[id]}</button>)}
      </div>
      <div className="pt-frame" role="tabpanel">
        <div className="pt-bar"><span className="logo">V</span><b>{LABEL[t]}</b><em>Northline Coaching demo workspace</em></div>
        <div className="pt-view" key={t}><View /></div>
      </div>
      <div className="pt-foot"><p>{LINE[t]}</p><a href={`/login?next=${encodeURIComponent(DEMO[t])}`} className="s-link">Open {LINK[t]} in the demo</a></div>
    </div>
  );
}
