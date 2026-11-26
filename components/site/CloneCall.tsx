'use client';
/* A clone answering in real time: pick whose clone, pick a question, watch it speak. One question per clone is outside its lane and gets flagged. */
import { useEffect, useRef, useState } from 'react';
import { useTypewriter } from '@/components/chat';

interface Q { q: string; a: string; from: string[]; flag?: string }
const CLONES: { id: string; name: string; role: string; asker: string; qs: Q[] }[] = [
  {
    id: 'coach', name: 'Head coach', role: 'Answers clients', asker: 'A client asks',
    qs: [
      { q: 'My knee is sore after yesterday. What should I do today?', a: 'Swap today\'s lunges and box jumps for the low-impact day in week 3. Keep the upper body work as written, and tell me tomorrow how the knee feels on stairs.', from: ['Knee and joint SOP', 'Program week 3', 'Check-in voice notes'] },
      { q: 'I\'m eating out tonight. What should I order?', a: 'Pick a protein you can see, double the vegetables, and keep the sauce on the side. Same rule we use on every travel week.', from: ['Nutrition setup doc', 'Group call, travel weeks'] },
      { q: 'I have chest pain when I run. Should I keep training?', a: 'Stop training and get this checked by a doctor before your next session. I\'ve sent this to the coach so they can follow up with you today.', from: [], flag: 'Medical question, flagged for the coach to review' },
    ],
  },
  {
    id: 'vp', name: 'VP of Sales', role: 'Answers new hires', asker: 'A new hire asks',
    qs: [
      { q: 'How do you want a proposal structured before it goes out?', a: 'Their problem in their words first, then the plan, then one price, not three. Get a second read from a lead before you send it.', from: ['Proposal training', 'Past proposals', 'Sales SOP'] },
      { q: 'What do I say when they ask for a discount on the first call?', a: 'Don\'t discount on call one. Ask what the budget is tied to, then offer the payment plan before you ever touch price.', from: ['Objection call library', 'Pricing guide'] },
      { q: 'Can I offer this client a 30% discount to close today?', a: 'Discounts over 10% need sign-off, so I can\'t approve that. I\'ve sent the deal to the VP with your note.', from: ['Discount policy'], flag: 'Pricing exception, flagged for the VP to approve' },
    ],
  },
  {
    id: 'ops', name: 'Head of Ops', role: 'Answers the team', asker: 'Support asks',
    qs: [
      { q: 'A client wants a refund 45 days in. What is the process?', a: 'Outside 30 days a refund needs sign-off. Log it in #ops-escalations, offer a pro-rated credit first, and send it to me if they decline.', from: ['Refund SOP v3', 'Ops sync recording', '#ops-escalations'] },
      { q: 'Who do I loop in when a client threatens a chargeback?', a: 'Pause their next billing, reply within the hour with the refund policy, and add me and finance to the thread.', from: ['Chargeback SOP', 'Finance handbook'] },
      { q: 'Can we cancel this client\'s contract early for them?', a: 'Early termination is a contract change, so a person has to decide it. I\'ve flagged it for the Head of Ops with the contract attached.', from: ['Contract terms'], flag: 'Legal change, flagged for the Head of Ops' },
    ],
  },
];

export function CloneCall() {
  const [c, setC] = useState(0);
  const [qi, setQi] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const clone = CLONES[c];
  const item = clone.qs[qi];
  const tw = useTypewriter(item.a, 2);
  const timer = useRef<number>();
  useEffect(() => { setSpeaking(!tw.done); }, [tw.done, item.a]);
  useEffect(() => () => { window.clearTimeout(timer.current); try { speechSynthesis.cancel(); } catch { /* no speech */ } }, []);

  const play = () => {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(item.a);
      u.rate = 1.02;
      u.onstart = () => setSpeaking(true);
      u.onend = () => setSpeaking(false);
      speechSynthesis.speak(u);
    } catch { /* browser without speech */ }
  };

  return (
    <div className="cc">
      <div className="cc-tabs" role="tablist" aria-label="Whose clone">
        {CLONES.map((x, k) => (
          <button key={x.id} role="tab" aria-selected={k === c} className={k === c ? 'on' : ''} onClick={() => { setC(k); setQi(0); try { speechSynthesis.cancel(); } catch { /* */ } }}>
            <b>{x.name}</b><small>{x.role}</small>
          </button>
        ))}
      </div>
      <div className="cc-body">
        <div className="cc-who">
          <span className={`cc-av ${speaking ? 'live' : ''}`} aria-hidden="true">{clone.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}</span>
          <div><b>{clone.name} clone</b><small className={speaking ? 'on' : ''}>{speaking ? 'Speaking' : 'Available around the clock'}</small></div>
          <button className="cc-play" onClick={play} disabled={!tw.done}>Play the reply</button>
        </div>
        <div className="cc-q"><small>{clone.asker}, by voice</small>{item.q}</div>
        <div className={`cc-wave ${speaking ? 'live' : ''}`} aria-hidden="true">
          {Array.from({ length: 56 }, (_, k) => <i key={k} style={{ ['--h' as string]: `${20 + Math.round(Math.abs(Math.sin(k * 0.61 + c) * Math.cos(k * 0.27)) * 75)}%`, animationDelay: `${(k % 7) * 70}ms` }} />)}
        </div>
        <div className={`cc-a ${item.flag ? 'flag' : ''}`} onClick={() => !tw.done && tw.finish()}>
          <p>{tw.shown}{!tw.done && <span className="caret" />}</p>
          {tw.done && item.flag && <div className="cc-flag">{item.flag}</div>}
          {tw.done && item.from.length > 0 && <div className="cc-from">Answers from {item.from.join(', ')}</div>}
        </div>
        <div className="cc-qs" role="group" aria-label="Ask another question">
          {clone.qs.map((x, k) => <button key={k} className={k === qi ? 'on' : ''} aria-pressed={k === qi} onClick={() => setQi(k)}>{x.q}</button>)}
        </div>
      </div>
    </div>
  );
}
