export type ChannelId = 'ads' | 'coldemail' | 'email' | 'calls' | 'dms';

export interface Campaign {
  id: string;
  name: string;
  /** Platform the numbers come from, e.g. Meta, TikTok, Instantly, Close */
  src: string;
}

export interface Channel {
  id: ChannelId;
  name: string;
  slug: string;
  costLabel: string;
  /** Top-of-funnel stage names, e.g. Impressions / Clicks / Leads */
  stages: [string, string, string];
  /** Labels for stage 1 -> 2 and stage 2 -> 3 conversion */
  rates: [string, string];
  blurb: string;
  campaigns: Campaign[];
}

export type RepRole = 'setter' | 'closer';

export interface Rep {
  id: string;
  name: string;
  role: RepRole;
  /** Setters: booked calls a day. Closers: closes a week. */
  target: number;
  /** Setters: monthly cash collected target for calls they set (the sheet's "Collections Target") */
  cashGoal?: number;
}

/** What the presenter types into the demo settings panel. */
export type DemoId = 'online' | 'smb';

export interface DemoSettings {
  /** Which demo: online business (coaches, info) or SMB with a sales team */
  demo: DemoId;
  name: string;
  niche: string;
  /** New revenue contracted per month, in dollars */
  revenue: number;
  /** Cash collected per month, in dollars */
  cash: number;
  /** The person the AI clone is built from */
  cloneName: string;
  cloneRole: string;
}

/** Everything the UI needs to know about which demo it is showing. */
export interface ProfileMeta {
  id: DemoId;
  label: string;
  labels: { setter: string; setters: string; closer: string; closers: string; dms: string };
  /** Ad platform whose self-reported numbers Vita checks, and the other paid platform */
  platform: string;
  platform2: string;
  /** Where the platform reports its numbers, e.g. Ads Manager */
  adsTool: string;
  /** Where cash is matched, and the CRM name */
  payments: string;
  crm: string;
  /** Names of the three offer tiers, smallest first, with their price label */
  offers: { key: 'intro' | 'core' | 'premium'; name: string; price: string; value: number }[];
  clone: { name: string; role: string; first: string };
  /** Role-based assistants in the Company Brain */
  roles: string[];
  revenueMin: number;
  revenueMax: number;
}

/** One campaign on one day. */
export interface Metrics {
  cost: number;
  top: number; // impressions / sent / dials / conversations
  mid: number; // clicks / replies / connects
  lead: number; // verified leads
  booked: number;
  showed: number;
  closed: number;
  rev: number; // contracted revenue
  cash: number; // cash actually collected (Stripe)
  repLeads: number; // what the ad platform claims
  repRev: number; // what the ad platform pixel claims
}

/**
 * One rep on one day.
 * Setters: booked/showed/closed are outcomes of calls THEY booked.
 * Closers: booked = calls on their calendar, showed = calls taken.
 */
export interface RepMetrics {
  dials: number;
  connects: number;
  conversations: number;
  /** DMs sent and worked (setters) */
  dms: number;
  booked: number;
  showed: number;
  noShows: number;
  offers: number;
  closed: number;
  rev: number;
  cash: number;
  /** Closed deals by offer tier */
  intro: number;
  core: number;
  premium: number;
}

export interface Day {
  date: string; // yyyy-mm-dd
  campaigns: Record<ChannelId, Metrics[]>; // same order as channel.campaigns
  reps: Record<string, RepMetrics>;
  selfBooked: number;
}

export interface Connector {
  id: string;
  name: string;
  pulls: string;
  color: string;
  connected: boolean;
  records: number;
  lastSyncSecondsAgo: number | null;
}

export interface Dataset {
  org: { name: string; niche: string; revenue: number; cash: number; profile: ProfileMeta };
  channels: Channel[];
  reps: Rep[];
  days: Day[];
  connectors: Connector[];
}

export type AttributionModel = 'last' | 'first' | 'linear';
