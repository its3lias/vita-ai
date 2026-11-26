import Link from 'next/link';
import { BrainPreview } from '@/components/site/BrainPreview';
import { RoleTabs } from '@/components/site/RoleTabs';

const BOOK = 'https://vitaclone-ai.vercel.app/book';

const SCATTER = ['Slack thread', 'Drive doc', 'Call recording', 'SOP, old version', 'Someone\'s head', 'Spreadsheet', 'Email chain', 'Meeting notes', 'Training video', 'CRM notes', 'Policy PDF', 'Voice memo'];

const COMPARE: [string, string, string][] = [
  ['What it knows', 'The public internet', 'Your SOPs, your pricing, and what was said on last week\'s client call'],
  ['Who sees what', 'No idea who in your company is allowed to see what', 'Respects permissions by role'],
  ['Where answers come from', 'Not from your material', 'Your own material, with the source of every answer'],
  ['How you get it', 'A blank chat box', 'Built into your workflows and implemented for you'],
];

const BUILT_ON: [string, string][] = [
  ['AI clones', 'A clone of a key person that answers in their own voice, from their own material, around the clock.'],
  ['New-hire training', 'New hires ask the Brain or a director\'s clone instead of waiting for someone to be free.'],
  ['AI team', 'Agents that do the tracking, score every lead, chase follow-ups and ask before anything they cannot undo.'],
  ['AI CRM', 'A pipeline, inbox, calendars and dialer designed around your sales process instead of a generic template.'],
  ['Custom GPTs', 'Like ChatGPT or Claude built for your company. It stays inside the company, and guardrails block what you don\'t want answered.'],
  ['Tracking', 'Revenue, cash and every rep\'s numbers pulled from your tools, with no manual reporting.'],
];

const FAQ: [string, string][] = [
  ['What can it learn from?', 'Your docs, SOPs, call recordings, Slack, Drive, trainings and CRM. We connect the sources you already use, and new material is picked up as it is added.'],
  ['Who can see what?', 'Each team gets its own assistant with strict permissions. Sales, operations and leadership each see only what they should, and every answer shows its sources.'],
  ['Is our data used to train public models?', 'No. The Brain is private to your company and is never used to train public models.'],
  ['Do we have to set it up ourselves?', 'No. We build it and implement it end to end, inside the tools your team already works in.'],
  ['Can people talk to it instead of typing?', 'Yes. Your team can type or talk to the Brain, and a clone can answer back in its person\'s voice.'],
  ['What does a clone answer from?', 'Only that person\'s own material, like their recorded trainings, calls and docs. Anything outside its lane is flagged for the person to review.'],
];

export default function Home() {
  return (
    <div className="site">
      <a href="#main" className="skip">Skip to content</a>
      <header className="s-nav">
        <Link href="/" className="s-brand"><span className="logo">V</span>Vita AI</Link>
        <nav aria-label="Sections">
          <a href="#clones">AI Clones</a>
          <a href="#teams">Use cases</a>
          <a href="#how">How it works</a>
          <a href="#security">Security</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="s-nav-r">
          <Link href="/login" className="s-link">Sign in</Link>
          <a href={BOOK} className="sbtn pri">Book a demo</a>
        </div>
      </header>

      <main id="main">
        <section className="s-hero">
          <div className="s-hero-t">
            <h1>Your company&apos;s AI brain</h1>
            <p className="s-lede">Vita AI turns everything your company knows into a private AI your whole team can ask, and that actually does the work.</p>
            <div className="s-ctas">
              <a href={BOOK} className="sbtn pri">Book a demo</a>
              <Link href="/login" className="sbtn">Open the live demo</Link>
            </div>
            <p className="s-fine">Answers come from your own docs, SOPs, calls and data. Each team sees only what it should.</p>
          </div>
          <BrainPreview />
        </section>

        <section className="s-sec s-problem">
          <div className="s-head">
            <h2>Your company already knows the answer. Your team can&apos;t get to it.</h2>
          </div>
          <ul className="s-scatter" aria-label="Where answers live today">
            {SCATTER.map(s => <li key={s}>{s}</li>)}
          </ul>
          <div className="s-three">
            <div><h3>Knowledge is scattered</h3><p>The answer exists somewhere. Finding it means searching three tools and then asking around anyway.</p></div>
            <div><h3>New hires take months to ramp</h3><p>They learn by interrupting people, because how things really get done was never written down in one place.</p></div>
            <div><h3>Your best people repeat themselves</h3><p>The people who know the most spend their day answering the same questions instead of doing the work only they can do.</p></div>
          </div>
        </section>

        <section className="s-sec" id="teams">
          <div className="s-head">
            <h2>Each department gets an assistant that knows its work and sees only its data</h2>
            <p>Questions your team could ask on day one.</p>
          </div>
          <RoleTabs />
          <p className="s-cap">Illustrative. Answers are written from your own material, with the sources attached.</p>
        </section>

        <section className="s-sec" id="how">
          <div className="s-head">
            <h2>One system that knows your business</h2>
            <p>We build it and implement it end to end, so you don&apos;t have to figure out AI on your own.</p>
          </div>
          <ol className="s-flow">
            <li><small>Your sources</small><h3>Docs, SOPs, calls, data</h3><p>Connected from the tools you already use. Nothing to re-write or re-upload.</p></li>
            <li><small>Company Brain</small><h3>One place that knows</h3><p>Searches everything and answers in plain English with the sources attached. Type or talk.</p></li>
            <li><small>Role-based bots</small><h3>Sales, ops, leadership</h3><p>Each team gets its own assistant. Strict permissions mean each sees only what it should.</p></li>
            <li><small>Custom modules</small><h3>Built for how you work</h3><p>Tools on top of the Brain, like an AI CRM shaped around your sales process.</p></li>
          </ol>
        </section>

        <section className="s-sec">
          <div className="s-head"><h2>Not another chatbot</h2><p>It retrieves from everywhere inside your company, and we build the rest around it.</p></div>
          <div className="s-table" role="table" aria-label="ChatGPT compared with Vita AI">
            <div className="s-tr s-th" role="row"><span role="columnheader" /><span role="columnheader">ChatGPT</span><span role="columnheader">Vita AI</span></div>
            {COMPARE.map(([k, a, b]) => (
              <div className="s-tr" role="row" key={k}><span role="rowheader">{k}</span><span role="cell">{a}</span><span role="cell"><b>{b}</b></span></div>
            ))}
          </div>
        </section>

        <section className="s-sec s-clone" id="clones">
          <div className="s-clone-t">
            <small className="s-kick">Our first rollout</small>
            <h2>Clone the people everyone needs</h2>
            <p>An AI clone answers in their place, in their own voice, from their own material, around the clock. Coaches sell access to theirs. Sales teams ramp new hires on a director&apos;s.</p>
            <Link href="/login?next=%2Fclone" className="sbtn">Try a clone in the demo</Link>
          </div>
          <figure className="s-clone-v" aria-label="Example of a director's clone answering a new hire by voice">
            <div className="cv-h"><span className="av">DB</span><div><b>Director clone</b><small>Available around the clock</small></div></div>
            <div className="cv-q"><small>A new hire, by voice</small>How do you want a client proposal structured before it goes out?</div>
            <div className="cv-wave" aria-hidden="true">{Array.from({ length: 48 }, (_, k) => <i key={k} style={{ height: `${18 + Math.round(Math.abs(Math.sin(k * 0.7) * Math.cos(k * 0.23)) * 70)}%` }} />)}</div>
            <div className="cv-a"><small>Director clone, 0:24</small>Problem in their words first, then the plan, then one price. Get a second read from a lead before it goes out.</div>
            <figcaption>Answers from: recorded team trainings, past proposals, SOPs</figcaption>
          </figure>
        </section>

        <section className="s-sec">
          <div className="s-head"><h2>The Brain is the base. Everything else is built on it.</h2></div>
          <dl className="s-grid">
            {BUILT_ON.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
          </dl>
        </section>

        <section className="s-sec s-demos">
          <div className="s-head"><h2>See it running on a real-looking business</h2><p>Two live demo workspaces with sample data. Sign in with the demo password to look around.</p></div>
          <div className="s-demo-row">
            <Link href="/login?next=%2Fdashboard%3Fdemo%3Donline" className="s-demo">
              <small>Online business</small>
              <h3>Northline Coaching</h3>
              <p>Setters and closers, a head coach&apos;s clone clients can buy access to, and Meta ads matched to real cash.</p>
              <span>Open this demo</span>
            </Link>
            <Link href="/login?next=%2Fdashboard%3Fdemo%3Dsmb" className="s-demo">
              <small>B2B services with a sales team</small>
              <h3>Ridgeline Partners</h3>
              <p>SDRs and account execs, a VP of Sales clone for new hires, and a CRM run by an AI team.</p>
              <span>Open this demo</span>
            </Link>
          </div>
        </section>

        <section className="s-sec" id="security">
          <div className="s-head"><h2>Your data stays yours</h2></div>
          <div className="s-three">
            <div><h3>Private to your company</h3><p>The Brain lives inside your company and answers only your team.</p></div>
            <div><h3>Role-based access</h3><p>Every source is permissioned by role. Anything marked for one team is invisible to every other assistant.</p></div>
            <div><h3>Never trains public models</h3><p>Your material is never used to train public AI models.</p></div>
          </div>
        </section>

        <section className="s-sec" id="faq">
          <div className="s-head"><h2>Questions</h2></div>
          <div className="s-faq">
            {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </section>

        <section className="s-end">
          <h2>Find out what your company would know if everyone could reach it</h2>
          <p>A short demo on your business, and an honest answer on whether a company brain makes sense for you.</p>
          <div className="s-ctas"><a href={BOOK} className="sbtn pri">Book a demo</a><Link href="/login" className="sbtn">Open the live demo</Link></div>
        </section>
      </main>

      <footer className="s-foot">
        <span className="s-brand"><span className="logo">V</span>Vita AI</span>
        <span>Your company&apos;s AI brain</span>
        <Link href="/login">Sign in</Link>
      </footer>
    </div>
  );
}
