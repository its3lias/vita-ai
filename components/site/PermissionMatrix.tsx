'use client';
/* Pick a role: its column lights up, the sources it can't open lock, and the same question gets that role's answer. */
import { useState } from 'react';

const ROLES = ['Sales', 'Ops', 'Support', 'New hires', 'Leadership'];
const SOURCES: { name: string; where: string; roles: string[] }[] = [
  { name: 'Sales call recordings', where: 'Zoom', roles: ['Sales', 'Leadership'] },
  { name: 'Pricing and payment plan guide', where: 'Drive', roles: ['Sales', 'Support', 'Leadership'] },
  { name: 'Refund and cancellation SOP', where: 'Drive', roles: ['Sales', 'Ops', 'Support', 'New hires', 'Leadership'] },
  { name: 'Client escalations channel', where: 'Slack', roles: ['Ops', 'Support', 'Leadership'] },
  { name: 'Team trainings', where: 'Loom', roles: ['Sales', 'Ops', 'Support', 'New hires', 'Leadership'] },
  { name: 'Sales comp plan', where: 'Drive', roles: ['Leadership'] },
  { name: 'Monthly P&L', where: 'Sheets', roles: ['Leadership'] },
];

export function PermissionMatrix() {
  const [role, setRole] = useState('Sales');
  const ri = ROLES.indexOf(role);
  const sees = SOURCES.filter(s => s.roles.includes(role)).length;
  const canMargin = role === 'Leadership';
  return (
    <div className="pm">
      <div className="pm-tabs" role="group" aria-label="Ask as">
        {ROLES.map(r => <button key={r} className={r === role ? 'on' : ''} aria-pressed={r === role} onClick={() => setRole(r)}>{r}</button>)}
      </div>
      <table className="pm-t" style={{ ['--c' as string]: ri }}>
        <caption className="sr">Which sources each role can see</caption>
        <thead><tr><th scope="col">Source</th>{ROLES.map(r => <th key={r} scope="col" className={r === role ? 'on' : ''}>{r}</th>)}</tr></thead>
        <tbody>
          {SOURCES.map(s => {
            const ok = s.roles.includes(role);
            return (
              <tr key={s.name} className={ok ? '' : 'locked'}>
                <th scope="row"><b>{s.name}</b><small>{s.where}</small></th>
                {ROLES.map(r => <td key={r} className={r === role ? 'on' : ''}>{s.roles.includes(r) ? <i className="y" aria-label="Can see" /> : <i className="n" aria-label="Can't see" />}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className={`pm-ask ${canMargin ? '' : 'no'}`} aria-live="polite">
        <small>{role} asks: What was our profit margin last month?</small>
        <p key={role}>{canMargin ? 'Answered from the Monthly P&L, with the source attached.' : `Not shared with ${role}. It comes from the Monthly P&L, which only Leadership can see.`}</p>
        <span>{sees} of {SOURCES.length} sources open to {role}</span>
      </div>
    </div>
  );
}
