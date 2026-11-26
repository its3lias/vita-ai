import type { Metadata } from 'next';
import Link from 'next/link';
import { CloneStats } from '@/components/site/CloneStats';
import { CloneCall } from '@/components/site/CloneCall';
import { LightStatement } from '@/components/site/LightStatement';
import { StepRail } from '@/components/site/StepRail';
import { SiteClose } from '@/components/site/SiteFooter';
import { BOOK } from '@/components/site/site-data';
import { ToolRow } from '@/components/site/Tools';

export const metadata: Metadata = {
  title: 'AI clones',
  description: 'AI clones of your key people that answer clients and staff in their own voice, from their own material, and flag anything outside their lane.',
};

const STEPS = [
  {
    t: 'Agree what it covers', d: 'With the person, on the record',
    detail: <><h3>The person signs off first</h3><p>We sit down with the person being cloned and agree which questions it answers and which go back to them. Nothing is cloned without their consent.</p>
      <ul className="chk"><li>Questions it answers alone</li><li>Questions it flags for review</li><li>Who can talk to it</li></ul></>,
  },
  {
    t: 'Train it on their material', d: 'Trainings, calls, docs, voice notes',
    detail: <><h3>Their words, not the internet&apos;s</h3><p>The clone learns from what the person has already recorded and written: team trainings, client calls, SOPs and voice notes, pulled from the tools you use.</p>
      <ToolRow slugs={['googledrive', 'zoom', 'loom', 'notion', 'googlemeet']} /></>,
  },
  {
    t: 'Set its guardrails', d: 'Medical, legal, pricing and the rest',
    detail: <><h3>It knows where its lane ends</h3><p>Medical, legal and pricing exceptions, and anything its material doesn&apos;t cover, get a short safe reply and a flag to the person instead of a guess.</p>
      <div className="flagrow"><span>Medical</span><span>Legal</span><span>Pricing exceptions</span><span>Out of scope</span></div></>,
  },
  {
    t: 'Review it every month', d: 'The person reads what it said',
    detail: <><h3>A monthly review with the person</h3><p>The person goes through what the clone answered and what it flagged. Where it was unsure, they record one answer and the gap is closed for next time.</p>
      <div className="mini-q"><div><b>Flagged this month</b><span>Read and answered</span></div><div><b>Unsure answers</b><span>One recording each</span></div></div></>,
  },
];

const USES = [
  { t: 'Sells access to an expert', d: 'Coaching, course and info companies sell access to the head coach\'s clone. Members get answers at 11pm in the coach\'s voice.', href: '/login?next=%2Fclone%3Fdemo%3Donline', k: 'Info and education demo' },
  { t: 'Ramps new hires faster', d: 'New reps ask the VP of Sales\'s clone how proposals and objections are handled, instead of waiting for a free slot.', href: '/login?next=%2Fclone%3Fdemo%3Dsmb', k: 'B2B services demo' },
  { t: 'Answers the team for leaders', d: 'The questions a founder gets ten times a week go to their clone, with sources the team can check.', href: '/login?next=%2Fclone', k: 'Live demo' },
];

export default function Clones() {
  return (
    <>
      <section className="s-hero s-enter">
        <div className="s-hero-t">
          <small className="s-kick">AI Clones</small>
          <h1><span className="ln">AI clones of your</span> <span className="ln">key people</span></h1>
          <p className="s-lede">A clone answers clients and staff in the person&apos;s own voice, from their own trainings, calls and docs, around the clock. Anything outside its lane goes back to them.</p>
          <div className="s-ctas">
            <a href={BOOK} className="sbtn pri">Book a demo</a>
            <Link href="/login?next=%2Fclone" className="sbtn">Try a clone in the demo</Link>
          </div>
        </div>
        <CloneCall />
      </section>

      <LightStatement lead="Why clone someone" text="Your best people answer the same questions every day. Their clone answers them in their voice, from their own material, so they get their day back for the work only they can do." />

      <section className="s-sec s-dark">
        <div className="s-head"><h2>How a clone is built</h2><p>Four steps with the person being cloned. We do the build; they decide what it says.</p></div>
        <StepRail steps={STEPS} label="How a clone is built" />
      </section>

      <section className="s-sec">
        <div className="s-head"><h2>Clone performance, every month</h2><p>Each clone has its own dashboard: what it answered, where it was unsure and what to record next, and what it earns or saves.</p></div>
        <CloneStats />
      </section>

      <section className="s-sec">
        <div className="s-head"><h2>Three ways teams use a clone</h2><p>Each one runs in a live demo workspace you can open.</p></div>
        <div className="s-cards">
          {USES.map(u => (
            <Link key={u.t} href={u.href} className="s-card">
              <small>{u.k}</small>
              <h3>{u.t}</h3>
              <p>{u.d}</p>
              <span className="s-go">Open this demo <svg className="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" /></svg></span>
            </Link>
          ))}
        </div>
      </section>

      <SiteClose title="Clone the person everyone waits on" line="A short call on who that is in your company, and what their clone would answer first." />
    </>
  );
}
