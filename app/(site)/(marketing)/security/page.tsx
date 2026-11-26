import type { Metadata } from 'next';
import Link from 'next/link';
import { Autonomy } from '@/components/site/Autonomy';
import { LightStatement } from '@/components/site/LightStatement';
import { PermissionMatrix } from '@/components/site/PermissionMatrix';
import { SiteClose } from '@/components/site/SiteFooter';
import { BOOK } from '@/components/site/site-data';

export const metadata: Metadata = {
  title: 'Security and permissions',
  description: 'The Vita AI Company Brain is private to your company, permissioned by role, and never used to train public models.',
};

const PILLARS = [
  { t: 'Private to your company', d: 'The Brain answers your team and nobody else. Your material stays inside the company it came from.' },
  { t: 'Access set by role', d: 'Every source is marked with the teams that may see it. The permission check runs before the search, not after.' },
  { t: 'Never trains public models', d: 'Your documents, calls and data are never used to train public AI models.' },
];

const GUARDS = [
  { t: 'Every answer shows its sources', d: 'People see where an answer came from and can open the document or the call to check it.' },
  { t: 'Clones flag what isn\'t theirs', d: 'Medical, legal and pricing exceptions get a short safe reply and go back to the person for review.' },
  { t: 'Agents ask before they act', d: 'The AI team asks a person before anything it can\'t undo, like a refund or a message to a client.' },
];

export default function Security() {
  return (
    <>
      <section className="s-hero s-enter">
        <div className="s-hero-t">
          <small className="s-kick">Security</small>
          <h1><span className="ln">Permissions for</span> <span className="ln">your Company Brain</span></h1>
          <p className="s-lede">Each team&apos;s assistant sees only the sources that team is allowed to see. Pick a role in the table to see what changes.</p>
          <div className="s-ctas">
            <a href={BOOK} className="sbtn pri">Book a demo</a>
            <Link href="/faq" className="sbtn">Read the security questions</Link>
          </div>
        </div>
        <PermissionMatrix />
      </section>

      <section className="s-sec">
        <div className="s-head"><h2>Three rules the Brain keeps</h2></div>
        <div className="s-pillars">
          {PILLARS.map(p => <div key={p.t}><h3>{p.t}</h3><p>{p.d}</p></div>)}
        </div>
      </section>

      <LightStatement lead="Role-based access" text="Anything marked for one team is invisible to every other team's assistant. Sales never sees payroll, support never sees the comp plan, and leadership sees everything with the source attached." />

      <section className="s-sec s-dark">
        <div className="s-head"><h2>Checks on every answer and action</h2><p>The same rules hold for the Brain, the clones and the AI team.</p></div>
        <div className="s-cards">
          {GUARDS.map(g => <div key={g.t} className="s-card s-card-still"><h3>{g.t}</h3><p>{g.d}</p></div>)}
        </div>
      </section>

      <section className="s-sec">
        <div className="s-head"><h2>Autonomy you set per agent</h2><p>Every agent on the AI team has the same three settings. Pick one to see what the Show-Rate agent does with a reschedule and a refund.</p></div>
        <Autonomy />
      </section>

      <SiteClose title="Walk through permissions with us" line="A short call on your teams and sources, and who should see what." />
    </>
  );
}
