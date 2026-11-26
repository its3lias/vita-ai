'use client';
/* The autonomy setting each agent has in the demo: the same job, three levels of letting go. */
import { useState } from 'react';

const LEVELS = [
  { id: 'suggest', label: 'Suggest only', what: 'Writes the reply to Sam and the refund note, then waits. A person sends both.', log: [['Drafted', 'Rebooking reply to Sam Quinn'], ['Drafted', 'Refund note for Rita Gomez'], ['Waiting', 'A person to send both']] },
  { id: 'approval', label: 'Ask before acting', what: 'Sends the rebooking reply on its own, because it can be undone. Asks before the refund, because it can\'t.', log: [['Sent', 'Rebooking reply to Sam Quinn'], ['Asked you', 'Refund of $1,500 to Rita Gomez'], ['Waiting', 'Your approval on the refund']] },
  { id: 'auto', label: 'Act on its own', what: 'Handles the routine work end to end, and still asks before anything it can\'t undo, like a refund.', log: [['Sent', 'Rebooking reply to Sam Quinn'], ['Moved', 'Sam\'s call to Thursday 2:30'], ['Asked you', 'Refund of $1,500 to Rita Gomez']] },
];

export function Autonomy() {
  const [i, setI] = useState(1);
  const l = LEVELS[i];
  return (
    <div className="au">
      <div className="pt-tabs" role="group" aria-label="How much the agent does on its own">
        {LEVELS.map((x, k) => <button key={x.id} className={k === i ? 'on' : ''} aria-pressed={k === i} onClick={() => setI(k)}>{x.label}</button>)}
      </div>
      <div className="pt-frame">
        <div className="pt-bar"><span className="logo">V</span><b>Show-Rate agent</b><em>{l.label}</em></div>
        <div className="au-body" key={l.id}>
          <p className="au-what">{l.what}</p>
          <ol className="au-log">{l.log.map(([a, b]) => <li key={b} className={a === 'Asked you' || a === 'Waiting' ? 'wait' : ''}><span>{a}</span>{b}</li>)}</ol>
        </div>
      </div>
    </div>
  );
}
