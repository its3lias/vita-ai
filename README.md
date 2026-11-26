# Vita AI

A sales demo of Vita AI: an **AI Team** of autonomous agents (lead scoring, speed-to-lead, show rate, pipeline upkeep, call coaching, tracking, ads), a **Company Brain** (sourced answers from the company's own docs, calls and data, with role-based permissions), an **AI Clone** of a key person, a **Knowledge library**, a working **CRM** (pipeline, contacts, conversations inbox, calendars and a power dialer with an AI mode), and **Tracking** with every channel, rep and dollar in one place.

**Status:** sales demo. Every number and answer comes from seeded sample content in `lib/`. Syncing and connectors are simulated. The footer always shows a "Sample data" label.

## Site and sign-in

- `/` is the public marketing site.
- `/login` signs into the demo with any work email and the shared demo password. Everything else (the demo pages and `/api/ask`) needs that sign-in, enforced in `middleware.ts`.
- The password comes from `DEMO_PASSWORD`. If it is not set, the fallback in `lib/auth.ts` is used (also listed in `.env.example`). Set your own in Vercel; changing it signs everyone out.

## Booking

`/book` is the site's own demo calendar: weekday slots from `components/site/booking-config.ts` (team time zone, hours, call length, how far ahead), shown in each visitor's time zone. Each booking is posted as JSON to `BOOKING_WEBHOOK_URL` (a Zapier, Make, Slack or Google Apps Script webhook). Without that variable the page refuses bookings rather than losing them.

## Two demos, two links

| Link | Sample business | Story it tells |
|---|---|---|
| `/dashboard?demo=online` | Northline Coaching, online coaching, about $115K a month. Setters and closers. Clone: Alex Rivera, Head Coach. | Ava is the best closer, Jay is well behind on sets, Meta over-reports leads by about 40%, clients can buy access to Alex's clone. |
| `/dashboard?demo=smb` | Ridgeline Partners, B2B services, about $500K a month. SDRs and account execs. Clone: Dana Brooks, VP of Sales. | Rachel is the best AE, Noah is well behind on meetings, LinkedIn over-reports leads by about 40%, new hires ramp in half the time with Dana's clone. |

Opening a link switches the demo and remembers it. You can also switch in the settings panel.

## Demo controls

- **Gear in the sidebar** (top bar on phones): pick the demo, type the prospect's business name, niche, contracted revenue and cash collected a month, and who the AI clone is of. The data rescales so the Month view lands on those numbers. Saved in the browser, so it survives a refresh.
- **Presenter mode** (same panel): hides the "Demo workspace" badge and speeds up the live logs.
- **Company Brain** (`/brain`): switch the role (Sales, Ops, Support, New hires, Leadership). Each role only sees its own sources; one chip per role is a question that role is not allowed to see, to show the permission moment. Live number questions ("How is Jay doing?") are answered from the CRM and tracking data.
- **AI Clone** (`/clone`): switch who is asking, ask by text or voice, turn on "Reply by voice". The last chip triggers a guardrail. Below: questions answered, hours saved, where the clone was unsure, and the clone offer (online) or new hire ramp (SMB).
- **CRM** (`/crm`, `/crm/contacts`): drag deals between stages, open a deal for the Vita summary and next step, log calls and notes, mark won or lost, add a contact. Every deal comes from the same sample data as the dashboards. Edits are saved in the browser; "Reset demo edits" puts it back.
- **AI Team** (`/agents`): seven agents post their work in #team, show live activity, and ask before anything they can't undo. Approving a proposal really does it: closes out stale deals, re-routes hot leads, sends rebook texts, adds coaching notes. @mention any agent to give it a job; each agent has its own page with an autonomy setting.
- **Lead scores** (1 to 99) appear on the pipeline, contacts, deal panel, inbox and dialer, with the reasons.
- **Conversations** (`/inbox`): SMS, email, calls and DMs per contact, built from each deal's history. Send a message or use "Suggest a reply" and the contact writes back.
- **Dialer** (`/dialer`): a queue ranked by lead score. "You dial" gives a live call screen with notes and outcomes; "AI dials" works the queue on its own with a live transcript. Every call is logged to the CRM, inbox and calendar.
- **Calendars** (`/calendar`): the week for every closer. Click an open slot to book a contact.
- Texts, emails and calls are simulated. Nothing leaves the browser.
- **Ask Vita** on the Tracking pages works with no API key.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY to let a model answer "Ask Vita"
npm run dev                  # http://localhost:3000
```

Node 18.17 or newer. `npm run build` type-checks and builds for production.

## What's in it

| Route | What it shows |
|---|---|
| `/brain` | Company Brain: role-based assistants, answers with sources, permissions |
| `/clone` | AI Clone chat, guardrails, monthly performance |
| `/knowledge` | Everything the Brain is trained on, who can see each source |
| `/agents` | AI Team: #team channel, approvals, live activity, agent roster |
| `/agents/[id]` | One agent: its job, autonomy, approvals, recent work, give it a job |
| `/inbox` | Conversations: SMS, email, calls and DMs in one inbox |
| `/dialer` | Power dialer and AI dialer |
| `/calendar` | Calendars per closer, book into open slots |
| `/crm` | Pipeline board: drag deals between stages, deal side panel with timeline and notes |
| `/crm/contacts` | Contacts table with search, stage filter and next step for each |
| `/` | Organization: cash vs revenue, ROAS, cost per close, funnel, auto-generated insights |
| `/attribution` | Revenue by channel with last-touch / first-touch / linear, and Meta-reported vs verified leads and ROAS |
| `/channels/[slug]` | One channel: KPIs, trend, funnel, campaign table |
| `/team` | Setters vs daily booking target, closers' close rate and cash. Click any rep. |
| `/team/[repId]` | One rep: KPIs vs the prior period, trend chart, and a table of **every day** in the range, regroupable by week or month |
| `/sources` | Connectors, live extraction log, custom URL extractor |

The range toggle at the top (Day, Week, Month, Quarter, 180 days, Year) applies to every page and is remembered per browser. Deltas compare against the previous period of the same length.

"Ask Vita" answers in the browser from the same data on screen (`lib/ask.ts`). It also posts a text snapshot to `/api/ask`; if `ANTHROPIC_API_KEY` is set, a model answers instead. The mic and "Read aloud" use the browser's Web Speech API (Chrome, Edge, Safari).

## How the code is laid out

```
app/                  pages (all client components) + API routes
  api/ask             Ask Vita
  api/sync/[connector] trigger a connector sync (call from a cron)
components/           Shell (sidebar, header, range), AskBar, charts, shared UI
lib/
  types.ts            Dataset, Day, Metrics, RepMetrics
  data/demo.ts        seeded demo generator (2 years of daily data)
  data/index.ts       getDataset(): the one place to swap in real data
  metrics.ts          aggregation, attribution, rep rows, insights
  ask.ts              context builder + rule-based answers
  connectors/         connector interface, Meta + Stripe stubs
supabase/schema.sql   tables, rollup views, row level security
```

Pages only ever call `getDataset()` and the functions in `lib/metrics.ts`. Replacing the demo with real data does not touch the UI.

## Going live

1. Create a Supabase project and run `supabase/schema.sql`. It was tested on Postgres 16: the two views `v_campaign_daily` and `v_rep_daily` return the same fields the dashboard uses.
2. Implement connectors in this order: **Stripe** (cash), **Meta** (spend), **GHL or Calendly** (appointments, show / no-show), **Close** (dials), **Instantly** (cold email). Each one upserts raw rows; see the comments in `lib/connectors/*.ts` for the endpoints.
3. Schedule `POST /api/sync/<connector>` (for example with Vercel Cron every 15 minutes).
4. Write `getSupabaseDataset()` in `lib/data/index.ts` that reads the two views into the `Dataset` shape, then set `NEXT_PUBLIC_DATA_SOURCE=supabase`.
5. Add Supabase Auth and an `org_members` row per user. The RLS policies already scope every table to the user's org.

Matching is the hard part, not fetching. A lead counts as "verified" when it becomes a non-duplicate contact; revenue counts when a Stripe charge is tied to a deal. Get Stripe-to-contact matching right first; it is what makes the "Meta says vs verified" numbers trustworthy.

## Deploy

No environment variables are required, but set `DEMO_PASSWORD` in Vercel so the demo is not behind the default password. Push to GitHub, then in Vercel choose Add New, Project, import the repo, keep the Next.js defaults and click Deploy. `ANTHROPIC_API_KEY` is optional.
