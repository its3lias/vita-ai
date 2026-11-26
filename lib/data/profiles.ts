/**
 * The two demos. Everything business specific lives here; the generator in
 * demo.ts reads a profile and never hardcodes a channel, rep or price.
 *
 * Story rules every profile follows (checked in demo.ts):
 * - the LAST setter is clearly behind target
 * - the FIRST closer is clearly the best
 * - the over-reporting platform claims 30 to 45% more leads than were real
 * - the paid channel (id 'ads') is the biggest revenue channel
 */
import type { Channel, Connector, DemoId, DemoSettings, ProfileMeta, Rep } from '../types';

export interface SimCampaign {
  id: string; name: string; src: string;
  /** Daily cost at base volume. Ads and setter cost scale with volume, tools scale gently. */
  cost: number; cpm?: number; top?: number;
  p1: number; p2: number; pB: number; pS: number; pC: number;
}
export interface SimChannel extends Omit<Channel, 'campaigns'> {
  weekend: number; // activity multiplier on Sat/Sun
  selfBook: number; // share of booked calls that book themselves (no setter)
  campaigns: SimCampaign[];
}

export interface Profile {
  meta: ProfileMeta;
  defaults: Omit<DemoSettings, 'demo'>;
  sim: SimChannel[];
  reps: Rep[];
  /** Per setter, same order as the setters in `reps` */
  dialShare: number[];
  connectSkill: number[];
  bookShare: number[];
  /** Outreach messages each setter works, and from which channel */
  msgShare: number[];
  msgChannel: 'dms' | 'coldemail';
  /** Per closer */
  closerShare: number[];
  closerSkill: number[];
  /** 20 deal sizes cycled through; tier cutoffs map them to the three offers */
  dealMix: number[];
  tierMax: [number, number];
  /** Sources whose self-reported numbers run high (the platform story) */
  paidSrcs: string[];
  connectors: Omit<Connector, 'lastSyncSecondsAgo'>[];
}

const mix = (...parts: [number, number][]) => parts.flatMap(([n, v]) => Array(n).fill(v) as number[]);

const ONLINE: Profile = {
  meta: {
    id: 'online', label: 'Online info and education',
    labels: { setter: 'Setter', setters: 'Setters', closer: 'Closer', closers: 'Closers', dms: 'DMs' },
    platform: 'Meta', platform2: 'TikTok', adsTool: 'Ads Manager', payments: 'Stripe', crm: 'GoHighLevel',
    offers: [{ key: 'intro', name: 'Intro', price: '$2K', value: 2000 }, { key: 'core', name: 'Core', price: '$3K', value: 3000 }, { key: 'premium', name: 'Premium', price: '$4.5K and up', value: 4500 }],
    clone: { name: 'Alex Rivera', role: 'Head Coach', first: 'Alex' },
    roles: ['Sales', 'Coaching', 'Support', 'New hires', 'Leadership'],
    revenueMin: 30000, revenueMax: 500000,
  },
  defaults: { name: 'Northline Coaching', niche: 'Online coaching', revenue: 115000, cash: 100000, cloneName: 'Alex Rivera', cloneRole: 'Head Coach' },
  sim: [
    { id: 'ads', slug: 'paid-ads', name: 'Paid Ads', costLabel: 'Ad spend', stages: ['Impressions', 'Clicks', 'Leads'], rates: ['CTR', 'Click to lead'], weekend: 1, selfBook: 0.5,
      blurb: 'Meta and TikTok, matched to CRM contacts and Stripe charges.',
      campaigns: [
        { id: 'vsl-broad', name: 'VSL · Broad', src: 'Meta', cost: 210, cpm: 62, p1: 0.011, p2: 0.08, pB: 0.38, pS: 0.68, pC: 0.3 },
        { id: 'webinar-lal', name: 'Webinar · LAL 1%', src: 'Meta', cost: 110, cpm: 74, p1: 0.013, p2: 0.13, pB: 0.24, pS: 0.62, pC: 0.25 },
        { id: 'retarget-30d', name: 'Retarget · 30d engagers', src: 'Meta', cost: 55, cpm: 96, p1: 0.018, p2: 0.12, pB: 0.55, pS: 0.74, pC: 0.32 },
        { id: 'tt-founder', name: 'Spark · Founder story', src: 'TikTok', cost: 45, cpm: 29, p1: 0.007, p2: 0.12, pB: 0.2, pS: 0.55, pC: 0.14 },
      ] },
    { id: 'coldemail', slug: 'cold-email', name: 'Cold Email', costLabel: 'Tool cost', stages: ['Sent', 'Replies', 'Positive replies'], rates: ['Reply rate', 'Positive rate'], weekend: 0.1, selfBook: 0,
      blurb: 'Sequences pulled from Instantly, replies classified by Vita.',
      campaigns: [
        { id: 'seq-a', name: 'Seq A · Coaches 30K to 100K', src: 'Instantly', cost: 75, top: 260, p1: 0.028, p2: 0.35, pB: 0.45, pS: 0.7, pC: 0.24 },
        { id: 'seq-b', name: 'Seq B · Podcast guests', src: 'Instantly', cost: 45, top: 140, p1: 0.035, p2: 0.3, pB: 0.45, pS: 0.7, pC: 0.25 },
      ] },
    { id: 'email', slug: 'email', name: 'Email', costLabel: 'Tool cost', stages: ['Delivered', 'Clicks', 'Hand raisers'], rates: ['Click rate', 'Click to hand raise'], weekend: 0.8, selfBook: 0.6,
      blurb: 'Nurture and broadcast emails to the owned list.',
      campaigns: [
        { id: 'nurture-7', name: 'Nurture · 7 day', src: 'GHL', cost: 15, top: 650, p1: 0.024, p2: 0.12, pB: 0.5, pS: 0.76, pC: 0.24 },
        { id: 'broadcast', name: 'Broadcast · Weekly', src: 'GHL', cost: 10, top: 420, p1: 0.018, p2: 0.08, pB: 0.5, pS: 0.7, pC: 0.22 },
      ] },
    { id: 'calls', slug: 'cold-calls', name: 'Cold Calls', costLabel: 'Setter cost', stages: ['Dials', 'Connects', 'Conversations'], rates: ['Connect rate', 'Conversation rate'], weekend: 0.15, selfBook: 0,
      blurb: 'Dialer activity synced from Close, every call logged to a rep.',
      campaigns: [
        { id: 'list-ad-nobook', name: 'List · Ad leads, no booking', src: 'Close', cost: 115, top: 55, p1: 0.32, p2: 0.6, pB: 0.14, pS: 0.62, pC: 0.24 },
        { id: 'list-cold', name: 'List · Cold coaches', src: 'Close', cost: 215, top: 170, p1: 0.08, p2: 0.5, pB: 0.12, pS: 0.55, pC: 0.19 },
      ] },
    { id: 'dms', slug: 'dms', name: 'DMs & Organic', costLabel: 'Cost', stages: ['Conversations', 'Replies', 'Qualified'], rates: ['Reply rate', 'Qualified rate'], weekend: 0.7, selfBook: 0,
      blurb: 'Instagram inbound and outbound DM conversations.',
      campaigns: [
        { id: 'ig-inbound', name: 'IG inbound DMs', src: 'Instagram', cost: 0, top: 22, p1: 0.6, p2: 0.4, pB: 0.14, pS: 0.7, pC: 0.3 },
        { id: 'ig-outbound', name: 'IG outbound', src: 'Instagram', cost: 0, top: 40, p1: 0.18, p2: 0.35, pB: 0.24, pS: 0.62, pC: 0.21 },
      ] },
  ],
  reps: [
    { id: 'marcus-reed', name: 'Marcus Reed', role: 'setter', target: 2 },
    { id: 'dani-ortiz', name: 'Dani Ortiz', role: 'setter', target: 2 },
    { id: 'jay-patel', name: 'Jay Patel', role: 'setter', target: 2 },
    { id: 'ava-brooks', name: 'Ava Brooks', role: 'closer', target: 4 },
    { id: 'tyler-nguyen', name: 'Tyler Nguyen', role: 'closer', target: 4 },
  ],
  dialShare: [0.39, 0.39, 0.22],
  connectSkill: [1.05, 1, 0.82],
  bookShare: [0.45, 0.4, 0.15],
  msgShare: [0.4, 0.4, 0.2],
  msgChannel: 'dms',
  closerShare: [0.53, 0.47],
  closerSkill: [1.24, 0.76],
  // 5 x $2,000, 8 x $3,000, 5 x $4,500, 2 x $6,000. Average $3,425.
  dealMix: mix([5, 2000], [8, 3000], [5, 4500], [2, 6000]),
  tierMax: [2000, 3000],
  paidSrcs: ['Meta', 'TikTok'],
  connectors: [
    { id: 'meta', name: 'Meta Ads', pulls: 'Campaigns, spend, leads, pixel events', color: '#1877f2', connected: true, records: 18420 },
    { id: 'tiktok', name: 'TikTok Ads', pulls: 'Campaigns, spend, leads', color: '#111111', connected: true, records: 3120 },
    { id: 'stripe', name: 'Stripe', pulls: 'Charges, refunds, payment plans', color: '#635bff', connected: true, records: 1204 },
    { id: 'ghl', name: 'GoHighLevel', pulls: 'Contacts, pipelines, appointments, emails', color: '#2f7bf5', connected: true, records: 22810 },
    { id: 'instantly', name: 'Instantly', pulls: 'Cold email sends, opens, replies', color: '#4d5bf9', connected: true, records: 61200 },
    { id: 'close', name: 'Close', pulls: 'Dials, connects, call recordings', color: '#13a3a3', connected: true, records: 31590 },
    { id: 'instagram', name: 'Instagram', pulls: 'DM conversations and replies', color: '#d62976', connected: true, records: 7410 },
    { id: 'calendly', name: 'Calendly', pulls: 'Booked, rescheduled, no-shows', color: '#006bff', connected: true, records: 2280 },
    { id: 'fathom', name: 'Fathom', pulls: 'Sales call transcripts and objections', color: '#7c3aed', connected: true, records: 640 },
    { id: 'google-drive', name: 'Google Drive', pulls: 'SOPs, programs and client docs for the Brain', color: '#1fa463', connected: true, records: 1380 },
    { id: 'kajabi', name: 'Kajabi', pulls: 'Course purchases and members', color: '#2b59ff', connected: false, records: 0 },
    { id: 'sheets', name: 'Google Sheets', pulls: 'Any manual tracker or legacy data', color: '#0f9d58', connected: false, records: 0 },
    { id: 'slack', name: 'Slack', pulls: 'Daily rep reports and EOD updates', color: '#4a154b', connected: false, records: 0 },
  ],
};

const SMB: Profile = {
  meta: {
    id: 'smb', label: 'SMB with a sales team',
    labels: { setter: 'SDR', setters: 'SDRs', closer: 'Account exec', closers: 'Account execs', dms: 'Emails' },
    platform: 'LinkedIn', platform2: 'Google', adsTool: 'Campaign Manager', payments: 'QuickBooks', crm: 'HubSpot',
    offers: [{ key: 'intro', name: 'Starter', price: '$8K', value: 8000 }, { key: 'core', name: 'Growth', price: '$15K', value: 15000 }, { key: 'premium', name: 'Enterprise', price: '$25K and up', value: 25000 }],
    clone: { name: 'Dana Brooks', role: 'VP of Sales', first: 'Dana' },
    roles: ['Sales', 'Operations', 'Support', 'New hires', 'Leadership'],
    revenueMin: 100000, revenueMax: 3000000,
  },
  defaults: { name: 'Ridgeline Partners', niche: 'B2B services', revenue: 500000, cash: 430000, cloneName: 'Dana Brooks', cloneRole: 'VP of Sales' },
  sim: [
    { id: 'ads', slug: 'paid', name: 'Paid Search & LinkedIn', costLabel: 'Ad spend', stages: ['Impressions', 'Clicks', 'Leads'], rates: ['CTR', 'Click to lead'], weekend: 0.35, selfBook: 0.35,
      blurb: 'Google Ads and LinkedIn, matched to HubSpot contacts and closed won deals.',
      campaigns: [
        { id: 'google-intent', name: 'Search · High intent terms', src: 'Google', cost: 1900, cpm: 300, p1: 0.023, p2: 0.07, pB: 0.32, pS: 0.78, pC: 0.27 },
        { id: 'li-leadgen', name: 'LinkedIn · Lead gen form', src: 'LinkedIn', cost: 1600, cpm: 190, p1: 0.0045, p2: 0.12, pB: 0.24, pS: 0.66, pC: 0.24 },
        { id: 'li-retarget', name: 'LinkedIn · Site retarget', src: 'LinkedIn', cost: 700, cpm: 160, p1: 0.006, p2: 0.1, pB: 0.4, pS: 0.76, pC: 0.3 },
        { id: 'google-comp', name: 'Search · Competitor terms', src: 'Google', cost: 800, cpm: 350, p1: 0.015, p2: 0.05, pB: 0.25, pS: 0.65, pC: 0.12 },
      ] },
    { id: 'coldemail', slug: 'outbound-email', name: 'Outbound Email', costLabel: 'Tool and data cost', stages: ['Sent', 'Replies', 'Positive replies'], rates: ['Reply rate', 'Positive rate'], weekend: 0.05, selfBook: 0,
      blurb: 'Sequences from Apollo, replies classified and routed to SDRs by Vita.',
      campaigns: [
        { id: 'seq-ops', name: 'Seq · Ops leaders, 50 to 500 staff', src: 'Apollo', cost: 320, top: 420, p1: 0.022, p2: 0.32, pB: 0.5, pS: 0.72, pC: 0.22 },
        { id: 'seq-trigger', name: 'Seq · Trigger: new funding', src: 'Apollo', cost: 180, top: 180, p1: 0.03, p2: 0.34, pB: 0.5, pS: 0.74, pC: 0.24 },
      ] },
    { id: 'email', slug: 'inbound', name: 'Inbound & SEO', costLabel: 'Content cost', stages: ['Visitors', 'Demo page views', 'Demo requests'], rates: ['To demo page', 'Request rate'], weekend: 0.4, selfBook: 0.7,
      blurb: 'Organic search, content and webinars, from HubSpot and Google Analytics.',
      campaigns: [
        { id: 'organic', name: 'Organic search', src: 'HubSpot', cost: 380, top: 1400, p1: 0.04, p2: 0.06, pB: 0.6, pS: 0.8, pC: 0.28 },
        { id: 'webinar', name: 'Webinars & guides', src: 'HubSpot', cost: 180, top: 500, p1: 0.05, p2: 0.05, pB: 0.55, pS: 0.75, pC: 0.24 },
      ] },
    { id: 'calls', slug: 'cold-calls', name: 'Cold Calls', costLabel: 'SDR cost', stages: ['Dials', 'Connects', 'Conversations'], rates: ['Connect rate', 'Conversation rate'], weekend: 0.03, selfBook: 0,
      blurb: 'Dialer activity from Salesloft, every call recorded in Gong and logged to an SDR.',
      campaigns: [
        { id: 'list-icp', name: 'List · ICP accounts', src: 'Salesloft', cost: 2600, top: 260, p1: 0.09, p2: 0.55, pB: 0.16, pS: 0.66, pC: 0.2 },
        { id: 'list-noshow', name: 'List · Inbound no-shows', src: 'Salesloft', cost: 1000, top: 70, p1: 0.3, p2: 0.6, pB: 0.2, pS: 0.62, pC: 0.22 },
      ] },
    { id: 'dms', slug: 'referrals', name: 'Referrals & Partners', costLabel: 'Partner fees', stages: ['Intros', 'Replies', 'Qualified'], rates: ['Reply rate', 'Qualified rate'], weekend: 0.1, selfBook: 0,
      blurb: 'Client referrals and partner intros, tracked in HubSpot.',
      campaigns: [
        { id: 'client-referrals', name: 'Client referrals', src: 'HubSpot', cost: 0, top: 6, p1: 0.8, p2: 0.6, pB: 0.6, pS: 0.85, pC: 0.36 },
        { id: 'partners', name: 'Partner channel', src: 'Partners', cost: 0, top: 9, p1: 0.6, p2: 0.45, pB: 0.45, pS: 0.75, pC: 0.24 },
      ] },
  ],
  reps: [
    { id: 'ethan-cole', name: 'Ethan Cole', role: 'setter', target: 2 },
    { id: 'maya-lin', name: 'Maya Lin', role: 'setter', target: 2 },
    { id: 'jordan-pierce', name: 'Jordan Pierce', role: 'setter', target: 2 },
    { id: 'noah-kim', name: 'Noah Kim', role: 'setter', target: 2 },
    { id: 'rachel-stone', name: 'Rachel Stone', role: 'closer', target: 2 },
    { id: 'derek-shaw', name: 'Derek Shaw', role: 'closer', target: 2 },
    { id: 'priya-raman', name: 'Priya Raman', role: 'closer', target: 2 },
  ],
  dialShare: [0.28, 0.27, 0.27, 0.18],
  connectSkill: [1.05, 1, 1, 0.8],
  bookShare: [0.31, 0.29, 0.28, 0.12],
  msgShare: [0.28, 0.27, 0.27, 0.18],
  msgChannel: 'coldemail',
  closerShare: [0.37, 0.32, 0.31],
  closerSkill: [1.3, 0.86, 0.82],
  // 6 x $8K, 8 x $15K, 4 x $25K, 2 x $40K. Average $17,400.
  dealMix: mix([6, 8000], [8, 15000], [4, 25000], [2, 40000]),
  tierMax: [8000, 15000],
  paidSrcs: ['LinkedIn', 'Google'],
  connectors: [
    { id: 'google-ads', name: 'Google Ads', pulls: 'Campaigns, spend, conversions', color: '#34a853', connected: true, records: 24110 },
    { id: 'linkedin', name: 'LinkedIn Ads', pulls: 'Campaigns, spend, lead gen forms', color: '#0a66c2', connected: true, records: 9840 },
    { id: 'hubspot', name: 'HubSpot', pulls: 'Contacts, deals, pipelines, web activity', color: '#ff7a59', connected: true, records: 48320 },
    { id: 'salesloft', name: 'Salesloft', pulls: 'Dials, connects, cadences', color: '#1b4fa0', connected: true, records: 57230 },
    { id: 'apollo', name: 'Apollo', pulls: 'Sequences, sends, replies', color: '#5a4fcf', connected: true, records: 88410 },
    { id: 'gong', name: 'Gong', pulls: 'Call recordings, transcripts, objections', color: '#8039df', connected: true, records: 4120 },
    { id: 'quickbooks', name: 'QuickBooks', pulls: 'Invoices, payments, AR', color: '#2ca01c', connected: true, records: 2210 },
    { id: 'google-drive', name: 'Google Drive', pulls: 'SOPs, proposals, playbooks for the Brain', color: '#1fa463', connected: true, records: 6380 },
    { id: 'slack', name: 'Slack', pulls: 'Deal desk, ops and support channels', color: '#4a154b', connected: true, records: 41200 },
    { id: 'zoom', name: 'Zoom', pulls: 'Trainings and internal meetings', color: '#0b5cff', connected: true, records: 860 },
    { id: 'notion', name: 'Notion', pulls: 'Wiki and onboarding pages', color: '#111111', connected: false, records: 0 },
    { id: 'zendesk', name: 'Zendesk', pulls: 'Support tickets and macros', color: '#03363d', connected: false, records: 0 },
  ],
};

export const PROFILES: Record<DemoId, Profile> = { online: ONLINE, smb: SMB };
export const profileFor = (id: DemoId | string | undefined): Profile => PROFILES[(id === 'smb' ? 'smb' : 'online') as DemoId];
