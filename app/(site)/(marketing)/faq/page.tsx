import type { Metadata } from 'next';
import { FaqSearch, type Faq } from '@/components/site/FaqSearch';
import { SiteClose } from '@/components/site/SiteFooter';

export const metadata: Metadata = {
  title: 'Questions',
  description: 'Answers about the Vita AI Company Brain, AI clones, permissions, setup and the live demo.',
};

const FAQ: Faq[] = [
  { topic: 'The Brain', q: 'What is the Company Brain?', a: 'One private AI that knows what your company knows. It searches your own docs, SOPs, call recordings and data, and answers in plain English with the sources attached.' },
  { topic: 'The Brain', q: 'What can it learn from?', a: 'Your docs, SOPs, call recordings, Slack, Drive, trainings and CRM. We connect the sources you already use, and new material is picked up as it is added.' },
  { topic: 'The Brain', q: 'How is it different from other AI companies?', a: 'General AI tools know the public internet and nothing about who in your company may see what. The Brain answers from your own material, respects permissions by role, and shows where each answer came from.' },
  { topic: 'The Brain', q: 'Can people talk to it instead of typing?', a: 'Yes. Your team can type or talk to the Brain.' },
  { topic: 'AI clones', q: 'What is an AI clone?', a: 'A voice-queryable clone of a key person that answers in their own voice, from their own material, around the clock.' },
  { topic: 'AI clones', q: 'What does a clone answer from?', a: 'Only that person\'s own material, like their recorded trainings, calls and docs. Anything outside its lane is flagged for the person to review.' },
  { topic: 'AI clones', q: 'Can a coach sell access to their clone?', a: 'Yes. In the online info and education demo, clients pay for access to the head coach\'s clone and ask it questions between calls.' },
  { topic: 'AI clones', q: 'Is anyone cloned without agreeing to it?', a: 'No. The person being cloned agrees what it covers before anything is built, and reviews what it said every month.' },
  { topic: 'Security', q: 'Who can see what?', a: 'Each team gets its own assistant with strict permissions. Sales, operations and leadership each see only what they should.' },
  { topic: 'Security', q: 'Is our data used to train public models?', a: 'No. The Brain is private to your company and is never used to train public models.' },
  { topic: 'Security', q: 'Can I see where an answer came from?', a: 'Yes. Every answer lists its sources, so people can open the document or the call and check it.' },
  { topic: 'Setup', q: 'Do we have to set it up ourselves?', a: 'No. We build it and implement it end to end, inside the tools your team already works in.' },
  { topic: 'Setup', q: 'What else can be built on the Brain?', a: 'AI clones, new-hire training, custom GPTs with guardrails, an AI CRM, an AI team of agents, and live tracking of revenue and reps.' },
  { topic: 'The demo', q: 'How do I get into the live demo?', a: 'Sign in with your work email and the demo password. If you don\'t have a password yet, book a demo and we will send one.' },
  { topic: 'The demo', q: 'Is the demo data real?', a: 'No. Both demo workspaces run on sample businesses, so you can click through everything without touching anyone\'s real data.' },
];

export default function FaqPage() {
  return (
    <>
      <section className="s-sec s-faq-page s-enter">
        <div className="s-head">
          <small className="s-kick">Questions</small>
          <h1 className="s-h1-sm"><span className="ln">Questions about Vita AI</span></h1>
          <p>{FAQ.length} answers about the Company Brain, AI clones, permissions, setup and the demo.</p>
        </div>
        <FaqSearch items={FAQ} />
      </section>
      <SiteClose title="Ask us the one that isn't here" line="A short demo on your business, with time for every question you bring." />
    </>
  );
}
