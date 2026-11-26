import type { Metadata } from 'next';
import Link from 'next/link';
import { HubDiagram } from '@/components/site/HubDiagram';
import { QuestionTrace } from '@/components/site/QuestionTrace';
import { StepRail } from '@/components/site/StepRail';
import { SiteClose } from '@/components/site/SiteFooter';
import { BOOK } from '@/components/site/site-data';
import { ToolRow } from '@/components/site/Tools';

export const metadata: Metadata = {
  title: 'How it works',
  description: 'How the Vita AI Company Brain connects your tools, sets who sees what, and answers your team with sources.',
};

const ROLLOUT = [
  {
    t: 'Map what your company knows', d: 'Where the answers live today',
    detail: <><h3>We find the answers first</h3><p>We go through where your team looks for answers today: the drives, the call recordings, the Slack channels, the people everyone asks. That list becomes the Brain&apos;s sources.</p></>,
  },
  {
    t: 'Connect and permission', d: 'Your tools, each team\'s access',
    detail: <><h3>Connected, with access by role</h3><p>We connect the tools you already use and mark every source with the teams that may see it. New material is picked up as it is added.</p><ToolRow /></>,
  },
  {
    t: 'Roll out team by team', d: 'Each team gets its assistant',
    detail: <><h3>One team at a time</h3><p>Each department gets an assistant set up for its work and its questions, inside the tools it already uses. People type or talk to it.</p></>,
  },
  {
    t: 'Build on top of it', d: 'Clones, CRM, AI team, tracking',
    detail: <><h3>Modules shaped around how you work</h3><p>Once the Brain knows the business, we build what you need on it: AI clones of key people, an AI CRM, agents that do the follow-up, and live tracking.</p></>,
  },
];

const MODULES = [
  { t: 'AI clones', d: 'A key person, answering in their own voice around the clock.', href: '/clones' },
  { t: 'AI CRM', d: 'Pipeline, inbox, calendars and a dialer, built around your sales process.', href: '/login?next=%2Fcrm' },
  { t: 'AI team', d: 'Agents that score leads, chase follow-ups and ask before anything they can\'t undo.', href: '/login?next=%2Fagents' },
  { t: 'Tracking', d: 'Revenue, cash and every rep\'s numbers, pulled from your tools.', href: '/login?next=%2Fdashboard' },
];

export default function HowItWorks() {
  return (
    <>
      <section className="s-hero s-enter">
        <div className="s-hero-t">
          <small className="s-kick">How it works</small>
          <h1><span className="ln">How the Company</span> <span className="ln">Brain works</span></h1>
          <p className="s-lede">We connect the tools your company already uses, mark who may see each source, and give every team an assistant that answers from them with the sources attached.</p>
          <div className="s-ctas">
            <a href={BOOK} className="sbtn pri">Book a demo</a>
            <Link href="/login?next=%2Fbrain" className="sbtn">Ask the Brain in the demo</Link>
          </div>
        </div>
        <HubDiagram />
      </section>

      <section className="s-sec s-dark">
        <div className="s-head"><h2>One question, start to answer</h2><p>Every answer passes the same four stages. The permission check comes before the search, so a team never sees what it shouldn&apos;t.</p></div>
        <QuestionTrace />
      </section>

      <section className="s-sec">
        <div className="s-head"><h2>Rollout in four steps</h2><p>We build it and implement it end to end. Your team keeps working in the tools it has.</p></div>
        <StepRail steps={ROLLOUT} label="Rollout steps" />
      </section>

      <section className="s-sec">
        <div className="s-head"><h2>Modules built on the Brain</h2><p>Each one is running in the live demo.</p></div>
        <div className="s-cards s-cards-4">
          {MODULES.map(m => (
            <Link key={m.t} href={m.href} className="s-card">
              <h3>{m.t}</h3><p>{m.d}</p>
              <span className="s-go">{m.href === '/clones' ? 'See AI clones' : 'Open it in the demo'} <svg className="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" /></svg></span>
            </Link>
          ))}
        </div>
      </section>

      <SiteClose title="See it built on your own material" line="A short call on your tools and teams, and what the Brain would answer first." />
    </>
  );
}
