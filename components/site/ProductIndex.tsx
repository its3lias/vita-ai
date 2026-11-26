import Link from 'next/link';

/* The product index: each part of Vita AI set large, with what it does and where to see it. Hover draws the arrow in. */
const ITEMS = [
  { n: 'Company Brain', d: 'Answers from your own docs, calls and data, with the sources attached', href: '/how-it-works' },
  { n: 'AI Clones', d: 'Your key people, answering in their own voice around the clock', href: '/clones' },
  { n: 'Role assistants', d: 'One assistant per team, each seeing only its own data', href: '/use-cases' },
  { n: 'AI Team', d: 'Agents that score leads, chase follow-ups and ask before they act', href: '/login?next=%2Fagents' },
  { n: 'AI CRM', d: 'Pipeline, inbox, calendars and a dialer built around your sales process', href: '/login?next=%2Fcrm' },
];

export function ProductIndex() {
  return (
    <ol className="pi">
      {ITEMS.map((it, i) => (
        <li key={it.n}>
          <Link href={it.href}>
            <span className="pi-n">{it.n}</span>
            <span className="pi-d">{it.d}</span>
            <span className="pi-i">/0.{i + 1}</span>
            <svg className="pi-arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
          </Link>
        </li>
      ))}
    </ol>
  );
}
