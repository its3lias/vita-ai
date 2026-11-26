'use client';
/* Questions you can filter by topic or search; matches are marked in the text. */
import { useMemo, useState } from 'react';

export interface Faq { topic: string; q: string; a: string }

function mark(text: string, term: string): React.ReactNode {
  if (!term) return text;
  const i = text.toLowerCase().indexOf(term.toLowerCase());
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + term.length)}</mark>{mark(text.slice(i + term.length), term)}</>;
}

export function FaqSearch({ items }: { items: Faq[] }) {
  const topics = ['All', ...Array.from(new Set(items.map(f => f.topic)))];
  const [topic, setTopic] = useState('All');
  const [term, setTerm] = useState('');
  const t = term.trim();
  const shown = useMemo(() => items.filter(f => (topic === 'All' || f.topic === topic) && (!t || (f.q + ' ' + f.a).toLowerCase().includes(t.toLowerCase()))), [items, topic, t]);
  return (
    <div className="fq">
      <div className="fq-bar">
        <label className="fq-search"><span className="sr">Search questions</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
          <input type="search" value={term} onChange={e => setTerm(e.target.value)} placeholder="Search questions" />
        </label>
        <div className="fq-topics" role="group" aria-label="Topics">
          {topics.map(x => <button key={x} className={x === topic ? 'on' : ''} aria-pressed={x === topic} onClick={() => setTopic(x)}>{x}</button>)}
        </div>
      </div>
      <p className="fq-count" aria-live="polite">{shown.length} {shown.length === 1 ? 'question' : 'questions'}</p>
      <div className="s-faq">
        {shown.map(f => <details key={f.q} open={!!t}><summary><span>{mark(f.q, t)}</span></summary><p>{mark(f.a, t)}</p></details>)}
        {!shown.length && <p className="fq-none">No question matches “{t}”. Try a shorter word, or book a demo and ask us directly.</p>}
      </div>
    </div>
  );
}
