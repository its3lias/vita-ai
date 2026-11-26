-- Vita OS schema (Postgres / Supabase)
--
-- Design: connectors write RAW records (spend rows, contacts, appointments,
-- deals, payments). The dashboard reads two rollup views, v_campaign_daily and
-- v_rep_daily, which return the same numbers the demo dataset produces.
-- Every number on screen can be traced back to a raw row.
--
-- Dates are bucketed in UTC. If an org needs local days, replace ::date with
-- (ts at time zone o.timezone)::date in the views.

create extension if not exists pgcrypto;

-- ---------- tenancy ----------
create table orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  niche text,
  timezone text not null default 'America/Los_Angeles',
  created_at timestamptz not null default now()
);

create table org_members (
  org_id uuid not null references orgs(id) on delete cascade,
  user_id uuid not null,               -- auth.users.id
  role text not null default 'owner' check (role in ('owner','admin','rep','viewer')),
  primary key (org_id, user_id)
);

-- ---------- setup ----------
create table campaigns (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  channel text not null check (channel in ('ads','coldemail','email','calls','dms')),
  name text not null,
  source text not null,                -- Meta, TikTok, Instantly, Close, GHL, Instagram...
  external_id text,                    -- id in the source system
  daily_fixed_cost numeric(12,2) not null default 0,  -- tools / setter cost for non-ad channels
  active boolean not null default true,
  unique (org_id, source, external_id)
);

create table reps (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  name text not null,
  email text,
  role text not null check (role in ('setter','closer')),
  target numeric(8,2) not null default 3, -- setters: booked/day, closers: closes/week
  active boolean not null default true
);

-- ---------- raw facts written by connectors ----------
-- What the ad platform says (Meta / TikTok / Google insights, one row per campaign per day)
create table ad_spend_daily (
  campaign_id uuid not null references campaigns(id) on delete cascade,
  date date not null,
  spend numeric(12,2) not null default 0,
  impressions int not null default 0,
  clicks int not null default 0,
  platform_leads int not null default 0,
  platform_revenue numeric(12,2) not null default 0,
  primary key (campaign_id, date)
);

-- Outbound activity (dialer, cold email tool, DM tracker). rep_id null = not tied to a rep.
create table outreach_daily (
  id bigserial primary key,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  rep_id uuid references reps(id) on delete set null,
  date date not null,
  top_count int not null default 0,        -- dials / emails sent / delivered / DMs
  mid_count int not null default 0,        -- connects / replies / clicks
  qualified_count int not null default 0   -- conversations / positive replies / hand raisers
);
create unique index outreach_daily_uniq on outreach_daily (campaign_id, date, coalesce(rep_id, '00000000-0000-0000-0000-000000000000'::uuid));

create table contacts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  name text,
  email text,
  phone text,
  first_campaign_id uuid references campaigns(id),
  last_campaign_id uuid references campaigns(id),
  platform_lead_id text,                    -- e.g. Meta lead id, for matching
  is_qualified boolean not null default true, -- false = duplicate / junk, excluded from verified leads
  created_at timestamptz not null default now()
);
create index on contacts (org_id, lower(email));

create table appointments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  contact_id uuid references contacts(id) on delete set null,
  campaign_id uuid references campaigns(id),
  setter_id uuid references reps(id),       -- null = self-booked from a funnel
  closer_id uuid references reps(id),
  booked_at timestamptz not null,
  scheduled_for timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','showed','no_show','canceled')),
  offer_made boolean not null default false,
  external_id text,                          -- Calendly / GHL event id
  unique (org_id, external_id)
);

create table deals (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  contact_id uuid references contacts(id) on delete set null,
  appointment_id uuid references appointments(id) on delete set null,
  campaign_id uuid references campaigns(id),
  setter_id uuid references reps(id),
  closer_id uuid references reps(id),
  amount numeric(12,2) not null,             -- contracted value
  closed_at timestamptz not null
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  deal_id uuid references deals(id) on delete set null,
  contact_id uuid references contacts(id) on delete set null,
  amount numeric(12,2) not null,             -- negative for refunds
  paid_at timestamptz not null,
  stripe_charge_id text unique
);

-- ---------- connector bookkeeping ----------
create table connectors (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  kind text not null,                        -- meta, stripe, ghl, close, instantly...
  status text not null default 'disconnected' check (status in ('connected','disconnected','error')),
  credentials_ref text,                      -- pointer to a secret, never the secret itself
  last_synced_at timestamptz,
  records bigint not null default 0,
  unique (org_id, kind)
);

create table sync_runs (
  id bigserial primary key,
  org_id uuid not null references orgs(id) on delete cascade,
  connector text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  rows_written int not null default 0,
  error text
);

-- ---------- rollups the dashboard reads ----------
create view v_campaign_daily with (security_invoker = true) as
with facts as (
  select campaign_id, date, spend as cost, impressions as top, clicks as mid, 0 as lead, 0 as booked, 0 as showed, 0 as closed,
         0::numeric as rev, 0::numeric as cash, platform_leads as rep_leads, platform_revenue as rep_rev
    from ad_spend_daily
  union all
  select campaign_id, date, 0, top_count, mid_count, 0, 0, 0, 0, 0, 0, 0, 0 from outreach_daily
  union all
  select c.id, d::date, c.daily_fixed_cost, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
    from campaigns c
    cross join generate_series(
      coalesce(least((select min(date) from ad_spend_daily), (select min(date) from outreach_daily)), current_date - 365),
      current_date, interval '1 day') d
   where c.daily_fixed_cost > 0 and c.active
  union all
  select last_campaign_id, created_at::date, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0 from contacts where is_qualified and last_campaign_id is not null
  union all
  select campaign_id, booked_at::date, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0 from appointments where status <> 'canceled' and campaign_id is not null
  union all
  select campaign_id, scheduled_for::date, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0 from appointments where status = 'showed' and campaign_id is not null
  union all
  select campaign_id, closed_at::date, 0, 0, 0, 0, 0, 0, 1, amount, 0, 0, 0 from deals where campaign_id is not null
  union all
  select d.campaign_id, p.paid_at::date, 0, 0, 0, 0, 0, 0, 0, 0, p.amount, 0, 0
    from payments p join deals d on d.id = p.deal_id where d.campaign_id is not null
)
select f.campaign_id, c.org_id, c.channel, f.date,
       sum(cost) as cost, sum(top) as top, sum(mid) as mid, sum(lead) as lead,
       sum(booked) as booked, sum(showed) as showed, sum(closed) as closed,
       sum(rev) as rev, sum(cash) as cash, sum(rep_leads) as rep_leads, sum(rep_rev) as rep_rev
  from facts f join campaigns c on c.id = f.campaign_id
 group by f.campaign_id, c.org_id, c.channel, f.date;

create view v_rep_daily with (security_invoker = true) as
with facts as (
  -- outbound activity
  select o.rep_id, o.date,
         case when c.channel = 'calls' then o.top_count else 0 end as dials,
         case when c.channel = 'calls' then o.mid_count else 0 end as connects,
         o.qualified_count as conversations,
         0 as booked, 0 as showed, 0 as no_shows, 0 as offers, 0 as closed, 0::numeric as rev, 0::numeric as cash
    from outreach_daily o join campaigns c on c.id = o.campaign_id where o.rep_id is not null
  -- appointments: credited to the setter who booked and the closer whose calendar it is
  union all
  select r.rep_id, a.booked_at::date, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0
    from appointments a cross join lateral (values (a.setter_id), (a.closer_id)) r(rep_id)
   where r.rep_id is not null and a.status <> 'canceled'
  union all
  select r.rep_id, a.scheduled_for::date, 0, 0, 0, 0,
         (a.status = 'showed')::int, (a.status = 'no_show')::int, (a.status = 'showed' and a.offer_made)::int, 0, 0, 0
    from appointments a cross join lateral (values (a.setter_id), (a.closer_id)) r(rep_id)
   where r.rep_id is not null and a.status in ('showed','no_show')
  -- deals and cash
  union all
  select r.rep_id, d.closed_at::date, 0, 0, 0, 0, 0, 0, 0, 1, d.amount, 0
    from deals d cross join lateral (values (d.setter_id), (d.closer_id)) r(rep_id) where r.rep_id is not null
  union all
  select r.rep_id, p.paid_at::date, 0, 0, 0, 0, 0, 0, 0, 0, 0, p.amount
    from payments p join deals d on d.id = p.deal_id
    cross join lateral (values (d.setter_id), (d.closer_id)) r(rep_id) where r.rep_id is not null
)
select f.rep_id, r.org_id, r.role, f.date,
       sum(dials) as dials, sum(connects) as connects, sum(conversations) as conversations,
       sum(booked) as booked, sum(showed) as showed, sum(no_shows) as no_shows, sum(offers) as offers,
       sum(closed) as closed, sum(rev) as rev, sum(cash) as cash
  from facts f join reps r on r.id = f.rep_id
 group by f.rep_id, r.org_id, r.role, f.date;

-- ---------- row level security: members only see their org ----------
alter table orgs enable row level security;
alter table org_members enable row level security;
alter table campaigns enable row level security;
alter table reps enable row level security;
alter table ad_spend_daily enable row level security;
alter table outreach_daily enable row level security;
alter table contacts enable row level security;
alter table appointments enable row level security;
alter table deals enable row level security;
alter table payments enable row level security;
alter table connectors enable row level security;
alter table sync_runs enable row level security;

create or replace function is_member(o uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from org_members m where m.org_id = o and m.user_id = auth.uid())
$$;

create policy member_read on orgs for select using (is_member(id));
create policy member_read on org_members for select using (user_id = auth.uid());
create policy member_read on campaigns for select using (is_member(org_id));
create policy member_read on reps for select using (is_member(org_id));
create policy member_read on contacts for select using (is_member(org_id));
create policy member_read on appointments for select using (is_member(org_id));
create policy member_read on deals for select using (is_member(org_id));
create policy member_read on payments for select using (is_member(org_id));
create policy member_read on connectors for select using (is_member(org_id));
create policy member_read on sync_runs for select using (is_member(org_id));
create policy member_read on ad_spend_daily for select using (exists (select 1 from campaigns c where c.id = campaign_id and is_member(c.org_id)));
create policy member_read on outreach_daily for select using (exists (select 1 from campaigns c where c.id = campaign_id and is_member(c.org_id)));
-- Writes happen server-side with the service role key (connectors), which bypasses RLS.
