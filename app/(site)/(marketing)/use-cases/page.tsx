import type { Metadata } from 'next';
import Link from 'next/link';
import { LightStatement } from '@/components/site/LightStatement';
import { SiteClose } from '@/components/site/SiteFooter';
import { QuestionFeed, TeamExplorer } from '@/components/site/UseCases';
import { BOOK } from '@/components/site/site-data';
import { ProductTour } from '@/components/site/ProductTour';

export const metadata: Metadata = {
  title: 'Use cases',
  description: 'What sales, operations, support, new hires and leadership ask the Vita AI Company Brain, and what each team is allowed to see.',
};

const BUSINESSES = [
  {
    k: 'Online info and education', t: 'Coaching, course and info companies',
    pts: ['Setters and closers ask the Brain for objections, scripts and payment plans', 'Clients buy access to the head coach\'s clone between calls', 'Ad spend matched to the cash that actually came in'],
    href: '/login?next=%2Fdashboard%3Fdemo%3Donline', demo: 'Northline Coaching',
  },
  {
    k: 'B2B services', t: 'Service firms with a sales team',
    pts: ['SDRs and account execs work from one AI CRM with lead scores', 'New hires ramp on the VP of Sales\'s clone', 'Proposals drafted from past wins and the pricing guide'],
    href: '/login?next=%2Fdashboard%3Fdemo%3Dsmb', demo: 'Ridgeline Partners',
  },
];

export default function UseCases() {
  return (
    <>
      <section className="s-hero s-enter">
        <div className="s-hero-t">
          <small className="s-kick">Use cases</small>
          <h1><span className="ln">Company Brain</span> <span className="ln">use cases by team</span></h1>
          <p className="s-lede">Sales, operations, support, new hires and leadership each get an assistant that answers their questions from your own material, and sees only their own data.</p>
          <div className="s-ctas">
            <a href={BOOK} className="sbtn pri">Book a demo</a>
            <Link href="/login?next=%2Fbrain" className="sbtn">Ask the Brain in the demo</Link>
          </div>
        </div>
        <QuestionFeed />
      </section>

      <section className="s-sec s-dark">
        <div className="s-head"><h2>Questions each team asks on day one</h2><p>Pick a team and open a question to see the answer it gets, and what that team&apos;s assistant never sees.</p></div>
        <TeamExplorer />
      </section>

      <LightStatement lead="New hires" text="A new hire's first month is mostly waiting for someone to be free. With the Brain and a director's clone, they ask the question the moment they have it and get the answer your best person would give." />

      <section className="s-sec">
        <div className="s-head"><h2>Two kinds of business, two live demos</h2><p>Each demo is a full workspace with sample data you can click through.</p></div>
        <div className="s-cards s-cards-2">
          {BUSINESSES.map(b => (
            <Link key={b.t} href={b.href} className="s-card s-card-lg">
              <small>{b.k}</small>
              <h3>{b.t}</h3>
              <ul className="chk">{b.pts.map(p => <li key={p}>{p}</li>)}</ul>
              <span className="s-go">Open the {b.demo} demo <svg className="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" /></svg></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="s-sec s-dark">
        <div className="s-head"><h2>What every team works in</h2><p>The Brain sits under the tools each team uses every day. These run in both demos.</p></div>
        <ProductTour tabs={['pipeline', 'inbox', 'tracking', 'knowledge', 'agents']} />
      </section>

      <SiteClose title="Start with the team that asks the most" line="A short call on which team loses the most time to questions, and what its assistant would answer first." />
    </>
  );
}
