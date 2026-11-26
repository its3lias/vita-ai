import type { Metadata } from 'next';
import Link from 'next/link';
import { HubDiagram } from '@/components/site/HubDiagram';
import { QuestionTrace } from '@/components/site/QuestionTrace';
import { StepRail } from '@/components/site/StepRail';
import { SiteClose } from '@/components/site/SiteFooter';
import { BOOK } from '@/components/site/site-data';
import { ToolRow } from '@/components/site/Tools';
import { ProductTour } from '@/components/site/ProductTour';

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

      <section className="s-sec s-ads">
        <div className="s-ads-t">
          <div className="s-head"><h2>Ad spend matched to real cash</h2><p>Vita pulls spend from your ad platforms on every sync and matches each lead to the CRM contact and the payment, so you see what each channel actually brings in.</p></div>
          <ToolRow slugs={['meta', 'tiktok', 'googleads', 'youtube']} />
        </div>
        <ul className="s-ads-l">
          <li><b>Leads the platforms over-count</b><span>Duplicates and fake contacts are removed before cost per lead is worked out. In the demo, Meta reports about 40% more leads than the CRM shows.</span></li>
          <li><b>Cash, not clicks</b><span>Every campaign is traced to the calls it booked, the deals it closed and the cash that landed in Stripe.</span></li>
          <li><b>Budget moved to what closes</b><span>The Ads Optimizer agent suggests where to move spend, and asks before it changes anything.</span></li>
        </ul>
      </section>

      <section className="s-sec">
        <div className="s-head"><h2>Rollout in four steps</h2><p>We build it and implement it end to end. Your team keeps working in the tools it has.</p></div>
        <StepRail steps={ROLLOUT} label="Rollout steps" />
      </section>

      <section className="s-sec">
        <div className="s-head"><h2>Modules built on the Brain</h2><p>Each one is running in the live demo. Try them here first.</p></div>
        <ProductTour tabs={['agents', 'pipeline', 'inbox', 'dialer', 'tracking', 'calendar']} />
      </section>

      <SiteClose title="See it built on your own material" line="A short call on your tools and teams, and what the Brain would answer first." />
    </>
  );
}
