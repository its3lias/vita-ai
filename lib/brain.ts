/**
 * Company Brain demo content: what the brain is trained on, and the answers it
 * gives, per demo. Everything is written as if retrieved from the company's own
 * material, with the sources attached, the way the website describes it.
 */
import type { Dataset, DemoId } from './types';

export type SourceType = 'SOP' | 'Call recordings' | 'Course' | 'Slack' | 'Doc' | 'DMs and voice notes' | 'Training videos' | 'Proposals' | 'Tickets' | 'Spreadsheet' | 'Wiki' | 'CRM';

export interface KSource {
  id: string;
  name: string;
  type: SourceType;
  where: string;
  /** How many files, calls or messages, at the default company size */
  items: number;
  unit: string;
  /** Roles that can see it; 'all' for everyone */
  roles: string[] | 'all';
  /** Minutes since last indexed */
  updatedMin: number;
  /** Shown as indexing live in the Knowledge library */
  indexing?: boolean;
}

export interface Ctx { org: string; clone: string; cloneFirst: string; cloneRole: string; offers: Dataset['org']['profile']['offers'] }

export interface KAnswer {
  id: string;
  /** Question shown as a chip, also matched */
  q: string;
  /** Words and phrases that point at this answer */
  keys: string[];
  roles: string[] | 'all';
  answer: (c: Ctx) => string;
  steps?: (c: Ctx) => string[];
  /** [source id, the specific file, call or thread inside it] */
  cites: [string, string][];
}

/* ---------------- Online business ---------------- */
const ONLINE_SOURCES: KSource[] = [
  { id: 'refund-sop', name: 'Refund and cancellation SOP', type: 'SOP', where: 'Google Drive', items: 4, unit: 'docs', roles: ['Sales', 'Support', 'New hires', 'Leadership'], updatedMin: 2880 },
  { id: 'sales-calls', name: 'Sales call recordings', type: 'Call recordings', where: 'Fathom', items: 640, unit: 'calls', roles: ['Sales', 'Leadership'], updatedMin: 14, indexing: true },
  { id: 'sales-playbook', name: 'Sales playbook and objection doc', type: 'Doc', where: 'Google Drive', items: 9, unit: 'docs', roles: ['Sales', 'New hires', 'Leadership'], updatedMin: 4320 },
  { id: 'pricing', name: 'Pricing and payment plan guide', type: 'Doc', where: 'Google Drive', items: 3, unit: 'docs', roles: ['Sales', 'Support', 'Leadership'], updatedMin: 10080 },
  { id: 'coaching-calls', name: 'Coaching and group call recordings', type: 'Call recordings', where: 'Zoom', items: 214, unit: 'calls', roles: ['Coaching', 'Leadership'], updatedMin: 45 },
  { id: 'program', name: '12 week program and curriculum', type: 'Course', where: 'Kajabi', items: 48, unit: 'lessons', roles: ['Coaching', 'Support', 'New hires', 'Leadership'], updatedMin: 20160 },
  { id: 'checkins', name: 'Client check-ins, DMs and voice notes', type: 'DMs and voice notes', where: 'Instagram and Voxer', items: 1204, unit: 'threads', roles: ['Coaching', 'Leadership'], updatedMin: 6, indexing: true },
  { id: 'onboarding', name: 'Client onboarding SOP', type: 'SOP', where: 'Google Drive', items: 6, unit: 'docs', roles: ['Coaching', 'Support', 'New hires', 'Leadership'], updatedMin: 7200 },
  { id: 'handbook', name: 'Team handbook and trainings', type: 'Training videos', where: 'Loom', items: 36, unit: 'videos', roles: 'all', updatedMin: 2160 },
  { id: 'escalations', name: '#client-escalations', type: 'Slack', where: 'Slack', items: 820, unit: 'messages', roles: ['Support', 'Leadership'], updatedMin: 22 },
  { id: 'comp-plan', name: 'Sales comp plan 2026', type: 'Doc', where: 'Google Drive', items: 1, unit: 'doc', roles: ['Leadership'], updatedMin: 30240 },
  { id: 'financials', name: 'Monthly P&L and cash forecast', type: 'Spreadsheet', where: 'Google Sheets', items: 14, unit: 'sheets', roles: ['Leadership'], updatedMin: 1440 },
  { id: 'crm', name: 'CRM and tracking, live numbers', type: 'CRM', where: 'Vita', items: 0, unit: 'live', roles: ['Sales', 'Leadership'], updatedMin: 0 },
];

const ONLINE_QA: KAnswer[] = [
  { id: 'refund', q: 'A client is asking for a refund 45 days in. What is our process?', roles: ['Sales', 'Support', 'New hires', 'Leadership'],
    keys: ['refund', 'money back', 'cancel', 'cancellation', '45 days', 'wants out'],
    answer: () => 'Outside the 30 day window, refunds need sign-off. Offer a pro-rated credit or a pause first, because most clients asking at day 45 are behind, not unhappy.',
    steps: c => ['Log the request in #client-escalations with the client name and start date.', 'Offer a pro-rated credit toward the next phase, or a two week pause.', `If they decline, send it to ${c.cloneFirst} for approval. Do not promise a refund on the call.`],
    cites: [['refund-sop', 'Refund and cancellation SOP v3'], ['escalations', 'Thread: refund requests, Oct'], ['handbook', 'Loom: handling unhappy clients']] },
  { id: 'objections', q: 'What objections came up in our last five lost deals and how did we respond?', roles: ['Sales', 'Leadership'],
    keys: ['objection', 'lost deal', 'lost deals', 'why did we lose', 'pushback', 'said no'],
    answer: () => 'Three of the last five were price, one was timing and one needed to talk to a spouse. The two price objections we saved were handled with the payment plan, framed as a monthly cost against what they spend now on things that have not worked.',
    steps: () => ['Price (3): we closed the two where the closer offered the payment plan before the prospect asked for a discount.', 'Timing (1): "after the holidays". The closer did not tie the start date to a goal date, so there was no urgency.', 'Spouse (1): the closer did not book a second call with both on it. The playbook says to always book it live.'],
    cites: [['sales-calls', 'Fathom: 5 lost calls, last 21 days'], ['sales-playbook', 'Objection doc, section 2']] },
  { id: 'follow-up', q: "Draft a follow-up for this prospect using our pricing guide and yesterday's call notes", roles: ['Sales', 'Leadership'],
    keys: ['follow up', 'followup', 'draft', 'write a message', 'email to prospect', 'text the prospect'],
    answer: c => `Here is a draft in our voice:\n\n"Hey Jordan, great talking yesterday. You said the goal is down 15 pounds before your trip in March and that doing it alone has not stuck. ${c.offers[1].name} is the program we talked about: ${c.offers[1].price}, or three monthly payments if that is easier. If you want to start Monday, reply START and I will send the onboarding link tonight."`,
    cites: [['sales-calls', 'Fathom: Jordan M., discovery call, yesterday'], ['pricing', 'Pricing and payment plan guide']] },
  { id: 'payment-plans', q: 'What payment plans can I offer?', roles: ['Sales', 'Support', 'Leadership'],
    keys: ['payment plan', 'installment', 'split', 'financing', 'pay monthly', 'price', 'pricing', 'how much'],
    answer: c => `Every offer can be paid in full or split. ${c.offers.map(o => `${o.name} is ${o.price}`).join(', ')}. Splits add about 10% and the first payment is taken before onboarding.`,
    steps: () => ['Paid in full: no fee, and they get the bonus kickoff call.', 'Two or three monthly payments: about 10% added, card on file.', 'Anything longer than three months needs leadership sign-off.'],
    cites: [['pricing', 'Pricing and payment plan guide, 2026'], ['sales-playbook', 'Closing section']] },
  { id: 'onboarding', q: 'What are the steps to onboard a new client?', roles: ['Coaching', 'Support', 'New hires', 'Leadership'],
    keys: ['onboard', 'onboarding', 'new client', 'kickoff', 'welcome', 'first week of a client'],
    answer: c => `Onboarding should be done within 48 hours of payment, and the client should hear from ${c.cloneFirst} or their coach on day one.`,
    steps: () => ['Send the welcome email and app invite within one hour of payment.', 'Book the kickoff call within 48 hours and send the intake form.', 'Coach reviews the intake and builds week one before the kickoff.', 'Add them to the check-in rotation and the community group.'],
    cites: [['onboarding', 'Client onboarding SOP v5'], ['handbook', 'Loom: kickoff call walkthrough']] },
  { id: 'disengaged', q: 'A client missed two check-ins. What do we do?', roles: ['Coaching', 'Support', 'Leadership'],
    keys: ['missed check', 'ghosting', 'disengaged', 'not responding', 'went quiet', 'missed two'],
    answer: c => `Two missed check-ins is our early churn signal. ${c.cloneFirst} wants a voice note, not a text, within 24 hours, and the plan made smaller for a week.`,
    steps: () => ['Send a short personal voice note that names their last win.', 'Cut the plan to the three non-negotiables for one week.', 'If there is no reply in 72 hours, flag them in #client-escalations.'],
    cites: [['checkins', 'Voice notes to at-risk clients, 38 examples'], ['coaching-calls', 'Group call: keeping clients engaged']] },
  { id: 'knee', q: 'My client has a sore knee. How should I adjust their session?', roles: ['Coaching', 'Leadership'],
    keys: ['knee', 'sore', 'injury', 'pain', 'hurt', 'modify', 'adjust their session'],
    answer: c => `${c.cloneFirst}'s rule: soreness gets a modified session, sharp pain gets a referral. Swap knee dominant work for hip dominant work, keep the session, and check in again tomorrow.`,
    steps: () => ['Replace squats and lunges with hip hinges, glute bridges and step ups to a low box if pain free.', 'Keep upper body and conditioning as planned so the week does not stall.', 'If the pain is sharp, swelling or lasts more than a few days, they see a physio before training legs again.'],
    cites: [['coaching-calls', 'Q&A call: training around knee pain'], ['program', 'Module 4: modifications']] },
  { id: 'nutrition', q: 'What is our starting nutrition setup for fat loss clients?', roles: ['Coaching', 'New hires', 'Leadership'],
    keys: ['macro', 'macros', 'nutrition', 'calories', 'protein', 'diet', 'fat loss'],
    answer: () => 'We start simple: a moderate calorie target, protein first, and no foods banned. Macros are only adjusted after two full weeks of data.',
    steps: () => ['Protein at about 0.8 to 1 gram per pound of goal bodyweight.', 'Calories at roughly 20% under maintenance, not lower in week one.', 'Review the trend weight after 14 days before changing anything.'],
    cites: [['program', 'Module 2: nutrition setup'], ['coaching-calls', 'Coach training: first two weeks']] },
  { id: 'first-week', q: 'What should I do in my first week here?', roles: ['New hires', 'Leadership', 'Sales', 'Coaching', 'Support'],
    keys: ['first week', 'new hire', 'just started', 'ramp', 'getting started', 'training plan'],
    answer: c => `Your first week is mostly listening. Watch the handbook videos, shadow calls, and ask the Brain or ${c.cloneFirst}'s clone before you ask a person.`,
    steps: () => ['Day 1 and 2: handbook videos and the sales or coaching playbook for your role.', 'Day 3 and 4: shadow at least six live calls and write down every question.', 'Day 5: run a practice call with your lead and review it together.'],
    cites: [['handbook', 'New hire track, 12 videos'], ['sales-playbook', 'Ramp checklist']] },
  { id: 'escalate', q: 'Who do I go to when something goes wrong with a client?', roles: 'all',
    keys: ['escalate', 'escalation', 'who do i ask', 'who do i go to', 'problem with a client', 'complaint'],
    answer: c => `Post it in #client-escalations first so there is a record. Billing goes to support, coaching questions to the client's coach, and anything about refunds or a public complaint goes to ${c.cloneFirst}.`,
    cites: [['escalations', '#client-escalations, pinned post'], ['handbook', 'Loom: who owns what']] },
  { id: 'chargeback', q: 'How do we handle a chargeback?', roles: ['Support', 'Leadership'],
    keys: ['chargeback', 'dispute', 'stripe dispute', 'charge back'],
    answer: () => 'Respond inside 72 hours with the signed agreement, the onboarding record and the check-in history. Never contact the client about it before support has filed the response.',
    steps: () => ['Pull the signed terms and the payment record.', 'Export their app logins, check-ins and call attendance.', 'Submit the evidence and log it in the chargeback tracker.'],
    cites: [['refund-sop', 'Chargeback section'], ['escalations', 'Thread: dispute playbook']] },
  { id: 'opener', q: 'What call opener is working best right now?', roles: ['Sales', 'New hires', 'Leadership'],
    keys: ['opener', 'script', 'start the call', 'first 60 seconds', 'best call'],
    answer: () => 'The opener with the best show to close rate this quarter asks for the goal and the deadline in the first minute, then repeats it back before any pitch.',
    steps: () => ['"Before anything else, what is the goal and by when?"', 'Repeat it back word for word.', '"What have you tried so far, and why do you think it did not stick?"'],
    cites: [['sales-calls', 'Top 20 closed calls, this quarter'], ['sales-playbook', 'Openers that work']] },
  { id: 'comp', q: 'What is the commission rate and bonus structure?', roles: ['Leadership'],
    keys: ['commission', 'comp plan', 'bonus', 'how much do closers make', 'pay structure', 'salary'],
    answer: () => 'Closers earn 10% of cash collected plus a 2% bonus above quota. Setters earn a base plus $50 per held call and 3% of cash on closed calls they set.',
    cites: [['comp-plan', 'Sales comp plan 2026']] },
  { id: 'margin', q: 'What was our profit margin last month?', roles: ['Leadership'],
    keys: ['profit', 'margin', 'p&l', 'p and l', 'expenses', 'net income', 'cash forecast'],
    answer: () => 'Net margin last month was 31%. Ad spend and sales commissions were the two biggest costs, and the cash forecast shows a positive balance through next quarter.',
    cites: [['financials', 'P&L, last month'], ['financials', 'Cash forecast, rolling 13 weeks']] },
  { id: 'testimonials', q: 'How do we collect client wins and testimonials?', roles: ['Coaching', 'Support', 'Leadership'],
    keys: ['testimonial', 'client win', 'review', 'case study', 'before and after'],
    answer: c => `Ask at the week 6 check-in, never at the end. ${c.cloneFirst} wants the win in the client's own words first, then a photo or video only if they offer.`,
    cites: [['onboarding', 'Wins and testimonials SOP'], ['checkins', 'Examples of win check-ins']] },
];

/* ---------------- SMB B2B services ---------------- */
const SMB_SOURCES: KSource[] = [
  { id: 'playbook', name: 'Sales playbook and qualification guide', type: 'Doc', where: 'Google Drive', items: 14, unit: 'docs', roles: ['Sales', 'New hires', 'Leadership'], updatedMin: 4320 },
  { id: 'gong', name: 'Sales call recordings', type: 'Call recordings', where: 'Gong', items: 4120, unit: 'calls', roles: ['Sales', 'Leadership'], updatedMin: 9, indexing: true },
  { id: 'proposals', name: 'Past proposals and templates', type: 'Proposals', where: 'Google Drive', items: 320, unit: 'proposals', roles: ['Sales', 'Operations', 'Leadership'], updatedMin: 1440 },
  { id: 'pricing', name: 'Pricing and discount approval matrix', type: 'Doc', where: 'Google Drive', items: 2, unit: 'docs', roles: ['Sales', 'Leadership'], updatedMin: 10080 },
  { id: 'delivery-sops', name: 'Delivery SOPs', type: 'Wiki', where: 'Notion', items: 86, unit: 'pages', roles: ['Operations', 'Support', 'New hires', 'Leadership'], updatedMin: 2880 },
  { id: 'kickoff', name: 'Client kickoff runbook', type: 'SOP', where: 'Notion', items: 7, unit: 'pages', roles: ['Operations', 'Support', 'Leadership'], updatedMin: 7200 },
  { id: 'tickets', name: 'Support tickets and macros', type: 'Tickets', where: 'Zendesk', items: 9800, unit: 'tickets', roles: ['Support', 'Operations', 'Leadership'], updatedMin: 4, indexing: true },
  { id: 'deal-desk', name: '#deal-desk', type: 'Slack', where: 'Slack', items: 6400, unit: 'messages', roles: ['Sales', 'Leadership'], updatedMin: 11 },
  { id: 'ops-esc', name: '#ops-escalations', type: 'Slack', where: 'Slack', items: 2100, unit: 'messages', roles: ['Operations', 'Support', 'Leadership'], updatedMin: 31 },
  { id: 'trainings', name: 'Sales and onboarding trainings', type: 'Training videos', where: 'Zoom', items: 140, unit: 'recordings', roles: ['Sales', 'New hires', 'Leadership'], updatedMin: 2160 },
  { id: 'security', name: 'Security and compliance pack', type: 'Doc', where: 'Google Drive', items: 11, unit: 'docs', roles: ['Sales', 'Support', 'Leadership'], updatedMin: 20160 },
  { id: 'comp-plan', name: 'Comp plans and quotas 2026', type: 'Doc', where: 'Google Drive', items: 3, unit: 'docs', roles: ['Leadership'], updatedMin: 30240 },
  { id: 'financials', name: 'Board deck and financials', type: 'Spreadsheet', where: 'Google Sheets', items: 22, unit: 'sheets', roles: ['Leadership'], updatedMin: 1440 },
  { id: 'crm', name: 'CRM and tracking, live numbers', type: 'CRM', where: 'Vita', items: 0, unit: 'live', roles: ['Sales', 'Leadership'], updatedMin: 0 },
];

const SMB_QA: KAnswer[] = [
  { id: 'refund', q: 'A client is asking for a refund 45 days in. What is our process?', roles: ['Operations', 'Support', 'Leadership', 'Sales'],
    keys: ['refund', 'credit', 'money back', 'cancel', 'cancellation', '45 days', 'terminate'],
    answer: () => 'Outside the 30 day window, refunds need sign-off. The steps:',
    steps: c => ['Log the request in #ops-escalations with the account and contract start date.', 'Offer a pro-rated service credit first.', `If they decline, send it to the Head of Ops for approval, and loop in ${c.cloneFirst} if the account is over $25K.`],
    cites: [['delivery-sops', 'Refund and credit SOP v3'], ['ops-esc', 'Ops sync notes, 12 Mar'], ['ops-esc', '#ops-escalations, pinned']] },
  { id: 'objections', q: 'What objections came up in our last five lost deals and how did we respond?', roles: ['Sales', 'Leadership'],
    keys: ['objection', 'lost deal', 'lost deals', 'why did we lose', 'pushback', 'closed lost'],
    answer: () => 'Two were "we already have a vendor", two were budget timing and one stalled in security review. We lost the vendor ones because we never quantified the switching cost.',
    steps: () => ['Incumbent vendor (2): the AE pitched features. The playbook says to price out what the current gap costs them per quarter.', 'Budget timing (2): both were next fiscal year. We did not offer a phased start.', 'Security review (1): the questionnaire sat for 19 days. Send the security pack on the first call.'],
    cites: [['gong', 'Gong: 5 closed lost calls, last 30 days'], ['playbook', 'Competitive section'], ['deal-desk', '#deal-desk threads']] },
  { id: 'follow-up', q: "Draft a follow-up for this prospect using our pricing guide and yesterday's call notes", roles: ['Sales', 'Leadership'],
    keys: ['follow up', 'followup', 'draft', 'write an email', 'email to prospect', 'recap email'],
    answer: c => `Here is a draft:\n\n"Hi Sarah, thanks for the time yesterday. You mentioned onboarding new locations takes your team about six weeks and you want it under three by Q2. Our ${c.offers[1].name} package (${c.offers[1].price}) covers the rollout plan and the first two locations, and we can phase the rest. I have attached two case studies from multi-site clients. Does Thursday work to walk your COO through the plan?"`,
    cites: [['gong', 'Gong: Sarah K., discovery, yesterday'], ['pricing', 'Pricing guide 2026'], ['proposals', 'Case studies: multi-site']] },
  { id: 'discount', q: 'How much can I discount without approval?', roles: ['Sales', 'Leadership'],
    keys: ['discount', 'approval', 'how low can', 'price match', 'negotiate', 'deal desk'],
    answer: c => `Account execs can discount up to 10% on their own. 10 to 20% needs ${c.cloneFirst}. Anything above 20% or with non-standard payment terms goes to #deal-desk for the CEO.`,
    steps: () => ['Always trade the discount for something: a longer term, a case study, or paying up front.', 'Post the request in #deal-desk with the deal size and the reason.'],
    cites: [['pricing', 'Discount approval matrix'], ['deal-desk', '#deal-desk, pinned rules']] },
  { id: 'proposal', q: 'How do you want a client proposal structured before it goes out?', roles: ['Sales', 'New hires', 'Leadership', 'Operations'],
    keys: ['proposal', 'structure', 'sow', 'scope of work', 'quote'],
    answer: c => `${c.cloneFirst}'s structure: their problem in their words first, then the outcome and timeline, then price. Never lead with our services.`,
    steps: () => ['Page 1: the problem, quoted from the discovery call.', 'Page 2: the outcome, milestones and what success looks like at 90 days.', 'Page 3: scope, team and price with two options, not three.', 'Send it after a walkthrough call, never cold by email.'],
    cites: [['proposals', 'Top 10 won proposals'], ['trainings', 'Proposal training, Dana'], ['playbook', 'Proposal checklist']] },
  { id: 'security', q: 'The prospect sent a security questionnaire. What do I send?', roles: ['Sales', 'Support', 'Leadership'],
    keys: ['security', 'soc 2', 'soc2', 'questionnaire', 'compliance', 'gdpr', 'data protection'],
    answer: () => 'Send the security pack first: SOC 2 Type II report under NDA, the data processing agreement and the pre-filled standard questionnaire. That answers about 80% of questions.',
    steps: () => ['Ask for the NDA before sharing the SOC 2 report.', 'Use the pre-filled questionnaire and only send custom answers to Ops for review.', 'Aim to turn it around in five business days.'],
    cites: [['security', 'Security pack, 2026'], ['deal-desk', 'Thread: security reviews that stalled deals']] },
  { id: 'kickoff', q: 'What are the steps to kick off a new client?', roles: ['Operations', 'Support', 'Leadership', 'New hires'],
    keys: ['kickoff', 'kick off', 'onboard', 'onboarding', 'new client', 'implementation'],
    answer: () => 'Kickoff happens within five business days of signature, run by the delivery lead with the AE on the call for the handoff.',
    steps: () => ['AE fills in the handoff doc: goals, stakeholders, promises made.', 'Delivery lead books kickoff and sends the agenda 48 hours before.', 'Agree success metrics and a 30, 60, 90 day plan on the call.', 'Weekly status email starts the Friday after kickoff.'],
    cites: [['kickoff', 'Client kickoff runbook v4'], ['delivery-sops', 'Handoff template']] },
  { id: 'sla', q: 'What is our support SLA and when do I escalate?', roles: ['Support', 'Operations', 'Leadership'],
    keys: ['sla', 'response time', 'ticket', 'support', 'escalate', 'urgent'],
    answer: () => 'First response within 4 business hours, 1 hour for anything marked urgent. Escalate to Ops if a ticket is reopened twice or the client mentions cancelling.',
    cites: [['tickets', 'Zendesk macros and SLA policy'], ['ops-esc', 'Escalation rules']] },
  { id: 'first-week', q: 'What should I do in my first week as an SDR?', roles: ['New hires', 'Sales', 'Leadership'],
    keys: ['first week', 'new hire', 'just started', 'ramp', 'getting started', 'new sdr'],
    answer: c => `Week one is product, ICP and listening. You should not book a meeting until you can pass the qualification quiz. Ask the Brain or ${c.cloneFirst}'s clone before pinging a person.`,
    steps: () => ['Day 1 and 2: playbook, ICP and the three case studies every SDR should know.', 'Day 3: listen to 10 Gong calls tagged "great discovery".', 'Day 4: shadow a senior SDR for a full call block.', 'Day 5: role play with your manager and pass the qualification quiz.'],
    cites: [['trainings', 'SDR onboarding track'], ['playbook', 'ICP and qualification guide']] },
  { id: 'icp', q: 'Who is our ideal customer and how do I qualify them?', roles: ['Sales', 'New hires', 'Leadership'],
    keys: ['icp', 'ideal customer', 'qualify', 'qualification', 'good fit', 'target account'],
    answer: () => 'Operations led companies with 50 to 500 staff, more than one location, and a named owner for the problem. Qualify on pain, timeline, budget owner and decision process before booking an AE.',
    cites: [['playbook', 'ICP and qualification guide'], ['gong', 'Calls tagged "strong qualification"']] },
  { id: 'handoff', q: 'When do I hand a meeting from SDR to AE?', roles: ['Sales', 'New hires', 'Leadership'],
    keys: ['handoff', 'hand off', 'pass to ae', 'book the ae', 'sdr to ae'],
    answer: () => 'Hand off once the prospect has confirmed the pain, a rough timeline and who signs. Book the AE live while they are on the phone and post the notes in the deal record.',
    cites: [['playbook', 'SDR to AE handoff rules'], ['deal-desk', 'Handoff examples']] },
  { id: 'custom-scope', q: 'How do we price a custom scope?', roles: ['Sales', 'Operations', 'Leadership'],
    keys: ['custom scope', 'custom pricing', 'scope', 'estimate', 'price a project', 'hours'],
    answer: c => `Ops estimates the hours, sales adds the margin. Start from the closest past proposal, never from a blank page, and keep custom work at or above the ${c.offers[1].name} margin.`,
    cites: [['proposals', 'Past custom proposals'], ['pricing', 'Margin floor by package']] },
  { id: 'renewal', q: 'What is our renewal process?', roles: ['Support', 'Operations', 'Sales', 'Leadership'],
    keys: ['renewal', 'renew', 'expansion', 'upsell', 'contract end'],
    answer: () => 'Start 90 days before the end date with a results review, send the renewal proposal at 60 days and flag any account without an exec sponsor to leadership.',
    cites: [['delivery-sops', 'Renewal playbook'], ['proposals', 'Renewal templates']] },
  { id: 'comp', q: 'What are the quota accelerators in the comp plan?', roles: ['Leadership'],
    keys: ['commission', 'comp plan', 'quota', 'accelerator', 'ote', 'bonus', 'salary'],
    answer: () => 'AEs earn 10% of first year contract value, rising to 14% above 100% of quota. SDRs earn $150 per held meeting and $400 per meeting that becomes a closed deal.',
    cites: [['comp-plan', 'Comp plans and quotas 2026']] },
  { id: 'margin', q: 'What is our gross margin by service line?', roles: ['Leadership'],
    keys: ['margin', 'gross margin', 'profit', 'p&l', 'board', 'financials', 'ebitda'],
    answer: () => 'Gross margin is 58% overall: managed services at 64%, projects at 49%. Custom projects are where margin leaks, mostly from scope that grew after signature.',
    cites: [['financials', 'Board deck, last quarter'], ['financials', 'Margin by service line']] },
];

const LIB: Record<DemoId, { sources: KSource[]; qa: KAnswer[] }> = {
  online: { sources: ONLINE_SOURCES, qa: ONLINE_QA },
  smb: { sources: SMB_SOURCES, qa: SMB_QA },
};

export const brainFor = (ds: Dataset) => LIB[ds.org.profile.id];
export const ctxFor = (ds: Dataset): Ctx => ({ org: ds.org.name, clone: ds.org.profile.clone.name, cloneFirst: ds.org.profile.clone.first, cloneRole: ds.org.profile.clone.role, offers: ds.org.profile.offers });
export const canSee = (roles: string[] | 'all', role: string) => roles === 'all' || roles.includes(role);

/** Scale source sizes with the company, so a bigger prospect has more material. */
export function sourceItems(ds: Dataset, s: KSource) {
  if (!s.items) return 0;
  const P = ds.org.profile;
  const vol = ds.org.revenue / (P.id === 'smb' ? 500000 : 115000);
  return Math.max(1, Math.round(s.items * Math.pow(vol, 0.6)));
}

const norm = (s: string) => ' ' + s.toLowerCase().replace(/[^a-z0-9&% ]/g, ' ').replace(/\s+/g, ' ') + ' ';

/** Best matching answer for a question, by keyword score. */
export function matchAnswer(ds: Dataset, question: string) {
  const q = norm(question);
  let best: { a: KAnswer; score: number } | null = null;
  for (const a of brainFor(ds).qa) {
    let score = 0;
    for (const k of a.keys) if (q.includes(' ' + k)) score += k.includes(' ') ? 2 : 1;
    if (norm(a.q) === q) score += 10;
    if (score && (!best || score > best.score)) best = { a, score };
  }
  return best?.a || null;
}

/** Questions that are about live numbers go to the CRM and tracking data. */
export function isCrmQuestion(ds: Dataset, question: string) {
  const q = norm(question);
  const words = ['how many', 'revenue', 'cash', 'show rate', 'close rate', 'roas', 'cost per', 'leads', 'booked', 'pipeline', 'this month', 'this week', 'best closer', 'behind', 'campaign', 'channel', 'how is', 'how are'];
  const names = ds.reps.map(r => ' ' + r.name.split(' ')[0].toLowerCase());
  return words.some(w => q.includes(' ' + w)) || names.some(n => q.includes(n));
}
