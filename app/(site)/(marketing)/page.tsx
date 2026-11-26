import Link from 'next/link';
import { ProductTour } from '@/components/site/ProductTour';
import { ProductIndex } from '@/components/site/ProductIndex';
import { SiteClose } from '@/components/site/SiteFooter';
import { BOOK } from '@/components/site/site-data';
import { BrainPreview } from '@/components/site/BrainPreview';
import { RoleTabs } from '@/components/site/RoleTabs';


const SCATTER = ['Slack thread', 'Drive doc', 'Call recording', 'SOP, old version', 'Someone\'s head', 'Spreadsheet', 'Email chain', 'Meeting notes', 'Training video', 'CRM notes', 'Policy PDF', 'Voice memo'];

const COMPARE: [string, string, string][] = [
  ['What it knows', 'The public internet', 'Your SOPs, your pricing, and what was said on last week\'s client call'],
  ['Who sees what', 'No idea who in your company is allowed to see what', 'Respects permissions by role'],
  ['Where answers come from', 'Not from your material', 'Your own material, with the source of every answer'],
  ['How you get it', 'A blank chat box', 'Built into your workflows and implemented for you'],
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
    <>
      
        <section className="s-hero s-enter">
          <div className="s-hero-t">
            <h1><span className="ln">Your company&apos;s</span> <span className="ln">AI brain</span></h1>
            <p className="s-lede">Vita AI turns everything your company knows into a private AI your whole team can ask, and that does the work: answers with sources, AI clones of your key people, and a CRM run by AI agents.</p>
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
          <Link href="/use-cases" className="s-more">See every team&apos;s use cases</Link>
        </section>

        <section className="s-sec s-dark" id="how">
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
          <Link href="/how-it-works" className="s-more">See how it works, step by step</Link>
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

        <section className="s-sec s-clone s-dark" id="clones">
          <div className="s-clone-t">
            <small className="s-kick">Our first rollout</small>
            <h2>Clone the people everyone needs</h2>
            <p>An AI clone answers in their place, in their own voice, from their own material, around the clock. Coaches sell access to theirs. Sales teams ramp new hires on a director&apos;s.</p>
            <Link href="/clones" className="sbtn">See how AI clones work</Link>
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
          <div className="s-head"><h2>Everything Vita AI runs on one Brain</h2><p>Each part is live in the demo workspace.</p></div>
          <ProductIndex />
        </section>

        <section className="s-sec s-dark">
          <div className="s-head"><h2>Inside the workspace</h2><p>The screens your team works in, running on one sample business. Click around: approve an agent, send a drafted reply, switch the dialer to AI mode.</p></div>
          <ProductTour />
        </section>

        <section className="s-sec s-demos">
          <div className="s-head"><h2>See it running on a real-looking business</h2><p>Two live demo workspaces with sample data. Sign in with the demo password to look around.</p></div>
          <div className="s-demo-row">
            <Link href="/login?next=%2Fdashboard%3Fdemo%3Donline" className="s-demo">
              <small>Online info and education</small>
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
          <Link href="/security" className="s-more">See how permissions work</Link>
        </section>

        <section className="s-sec" id="faq">
          <div className="s-head"><h2>Questions</h2></div>
          <div className="s-faq">
            {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
          <Link href="/faq" className="s-more">See all questions</Link>
        </section>

        <SiteClose title="Find out what your company would know if everyone could reach it" line="A short demo on your business, and a straight answer on whether a company brain fits it." />
    </>
  );
}
