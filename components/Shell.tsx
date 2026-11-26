'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useApp } from './AppProvider';
import { AskBar } from './AskBar';
import { DemoSettingsPanel, GearButton } from './DemoSettings';
import { RANGES } from '@/lib/range';
import { periodDays, channelBySlug, repById } from '@/lib/metrics';
import { initials, shortDate } from '@/lib/format';
import { ADMIN_ROLE, areaOf, canOpen, homeFor, personas, rolesFor, type Area } from '@/lib/access';

const Icon = {
  overview: <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>,
  attribution: <svg viewBox="0 0 24 24"><path d="M4 5h6l4 7h6M14 12l-4 7H4" /><circle cx="20" cy="12" r="1.5" /></svg>,
  team: <svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.5 3.5 5.2" /></svg>,
  brain: <svg viewBox="0 0 24 24"><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5.2A3 3 0 0 0 6 17a3 3 0 0 0 3 3h0V4z" /><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5.2A3 3 0 0 1 18 17a3 3 0 0 1-3 3h0V4z" /><path d="M9 4h6M9 20h6" /></svg>,
  clone: <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1-3.6 3.8-5.5 7-5.5s6 1.9 7 5.5" /><path d="M18.5 4.5c1.2 1 1.9 2.3 1.9 3.5s-.7 2.5-1.9 3.5" /></svg>,
  pipeline: <svg viewBox="0 0 24 24"><rect x="3.5" y="4" width="4.5" height="16" rx="1.2" /><rect x="9.75" y="4" width="4.5" height="11" rx="1.2" /><rect x="16" y="4" width="4.5" height="7" rx="1.2" /></svg>,
  contacts: <svg viewBox="0 0 24 24"><rect x="4" y="3.5" width="16" height="17" rx="2" /><circle cx="12" cy="10" r="2.8" /><path d="M7.8 17c.8-2 2.4-3.1 4.2-3.1s3.4 1.1 4.2 3.1" /></svg>,
  agents: <svg viewBox="0 0 24 24"><circle cx="8" cy="9" r="3" /><circle cx="16.5" cy="9" r="3" /><path d="M2.8 19c.7-3 2.8-4.6 5.2-4.6s4.5 1.6 5.2 4.6M12.5 15.2c.9-.5 2.4-.8 4-.8 2.4 0 4.5 1.6 5.2 4.6" /></svg>,
  inbox: <svg viewBox="0 0 24 24"><path d="M4 5.5h16v10.5a2 2 0 0 1-2 2H9l-4.5 3v-3H6a2 2 0 0 1-2-2z" /></svg>,
  calendar: <svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /></svg>,
  dialer: <svg viewBox="0 0 24 24"><path d="M6.5 3.5h3l1.5 4.5-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z" /></svg>,
  knowledge: <svg viewBox="0 0 24 24"><path d="M5 4.5h10.5L19 8v11.5H5z" /><path d="M15 4.5V8h4M8.5 12h7M8.5 15.5h5" /></svg>,
  sources: <svg viewBox="0 0 24 24"><ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" /><path d="M4.5 5.5v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-6M4.5 11.5v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-6" /></svg>,
};

export function Shell({ children }: { children: React.ReactNode }) {
  const { ds, range, setRange, days, presenter, role, setRole } = useApp();
  const path = usePathname() || '/';
  const router = useRouter();
  const people = personas(ds);
  const me = people.find(p => p.role === role) || people[people.length - 1];
  const can = (a: Area) => canOpen(role, a);
  const area = areaOf(path);
  const allowed = canOpen(role, area);
  const switchRole = (r: string) => { setRole(r); if (!canOpen(r, area)) router.push(homeFor(r)); };
  const [ago, setAgo] = useState(0);
  useEffect(() => { const t = setInterval(() => setAgo(a => (a >= 59 ? 0 : a + 1)), 1000); return () => clearInterval(t); }, []);

  const is = (href: string) => path.startsWith(href);
  let title = 'Organization';
  if (path.startsWith('/attribution')) title = 'Revenue attribution';
  else if (path.startsWith('/channels/')) title = channelBySlug(ds, path.split('/')[2])?.name || 'Channel';
  else if (path.startsWith('/team')) title = 'Sales team';
  else if (path.startsWith('/sources')) title = 'Data sources';
  else if (path.startsWith('/brain')) title = 'Company Brain';
  else if (path.startsWith('/clone')) title = `${ds.org.profile.clone.first}'s AI clone`;
  else if (path.startsWith('/knowledge')) title = 'Knowledge library';
  else if (path.startsWith('/crm/contacts')) title = 'Contacts';
  else if (path === '/agents') title = 'AI Team';
  else if (path.startsWith('/agents/')) title = 'AI Team';
  else if (path.startsWith('/inbox')) title = 'Conversations';
  else if (path.startsWith('/dialer')) title = 'Dialer';
  else if (path.startsWith('/calendar')) title = 'Calendars';
  else if (path.startsWith('/crm')) title = 'Pipeline';
  // Brain pages have their own chat and no date range
  const brainPage = ['/brain', '/clone', '/knowledge', '/crm', '/agents', '/inbox', '/dialer', '/calendar'].some(p => path.startsWith(p));
  const noRange = brainPage || path.startsWith('/sources') || !allowed;
  const rep = path.startsWith('/team/') ? repById(ds, path.split('/')[2]) : undefined;
  const tabTitle = rep ? rep.name : title;
  useEffect(() => { document.title = `${tabTitle} · ${ds.org.name} · Vita AI`; }, [tabTitle, ds.org.name]);

  const win = periodDays(ds, days);
  const sub = path.startsWith('/sources')
    ? 'Every system the business runs on, synced into one place'
    : path.startsWith('/brain') ? `${ds.org.name} · answers from your own material, with sources`
    : path.startsWith('/clone') ? `${ds.org.profile.clone.name}, ${ds.org.profile.clone.role} · ${ds.org.name}`
    : path.startsWith('/knowledge') ? `${ds.org.name} · what the Brain is trained on`
    : path.startsWith('/crm') ? `${ds.org.name} · every lead, call and deal in one place`
    : path.startsWith('/agents') ? `${ds.org.name} · 7 agents working`
    : path.startsWith('/inbox') ? `${ds.org.name} · SMS, email, calls and DMs in one inbox`
    : path.startsWith('/dialer') ? `${ds.org.name} · power dialer, ranked by lead score`
    : path.startsWith('/calendar') ? `${ds.org.name} · every call on every calendar`
    : days === 1 ? `${shortDate(win[0].date)} · ${ds.org.name}` : `${shortDate(win[0].date)} to ${shortDate(win[win.length - 1].date)} · ${ds.org.name}`;

  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><div className="logo">V</div><div><b>Vita AI</b><small>Company Brain</small></div><GearButton className="m-only" /></div>
        <div className="who">
          <span className="av sm">{initials(me.name)}</span>
          <div className="who-t">
            <b>{me.name}</b>
            <small>{me.role === ADMIN_ROLE ? 'Full access' : `${me.role} access`}</small>
          </div>
          <select aria-label="Signed in as" value={role} onChange={e => switchRole(e.target.value)}>
            {people.map(p => <option key={p.role} value={p.role}>{p.name}, {p.role}</option>)}
          </select>
        </div>
        <nav className="nav">
          {(can('org') || can('attribution') || can('team')) && <div className="grp">Tracking</div>}
          {can('org') && <Link href="/dashboard" className={is('/dashboard') ? 'on' : ''}>{Icon.overview}Organization</Link>}
          {can('attribution') && <Link href="/attribution" className={is('/attribution') ? 'on' : ''}>{Icon.attribution}Revenue attribution</Link>}
          {can('team') && <Link href="/team" className={is('/team') ? 'on' : ''}>{Icon.team}Sales team</Link>}
          <div className="grp">Company Brain</div>
          {can('brain') && <Link href="/brain" className={is('/brain') ? 'on' : ''}>{Icon.brain}Ask the Brain</Link>}
          {can('clone') && <Link href="/clone" className={is('/clone') ? 'on' : ''}>{Icon.clone}{ds.org.profile.clone.first}&apos;s clone</Link>}
          {can('knowledge') && <Link href="/knowledge" className={is('/knowledge') ? 'on' : ''}>{Icon.knowledge}Knowledge library</Link>}
          {can('agents') && <><div className="grp">AI Team</div>
          <Link href="/agents" className={is('/agents') ? 'on' : ''}>{Icon.agents}Agents</Link></>}
          {(['pipeline', 'contacts', 'inbox', 'calendar', 'dialer'] as Area[]).some(can) && <div className="grp">CRM</div>}
          {can('pipeline') && <Link href="/crm" className={path === '/crm' ? 'on' : ''}>{Icon.pipeline}Pipeline</Link>}
          {can('contacts') && <Link href="/crm/contacts" className={is('/crm/contacts') ? 'on' : ''}>{Icon.contacts}Contacts</Link>}
          {can('inbox') && <Link href="/inbox" className={is('/inbox') ? 'on' : ''}>{Icon.inbox}Conversations</Link>}
          {can('calendar') && <Link href="/calendar" className={is('/calendar') ? 'on' : ''}>{Icon.calendar}Calendars</Link>}
          {can('dialer') && <Link href="/dialer" className={is('/dialer') ? 'on' : ''}>{Icon.dialer}Dialer</Link>}
          {can('channels') && <><div className="grp">Channels</div>
          {ds.channels.map(c => (
            <Link key={c.id} href={`/channels/${c.slug}`} className={is(`/channels/${c.slug}`) ? 'on' : ''}>
              <span className="dot" style={{ background: `var(--c-${c.id})` }} />{c.name}
            </Link>
          ))}</>}
          {can('sources') && <><div className="grp">Data</div>
          <Link href="/sources" className={is('/sources') ? 'on' : ''}>{Icon.sources}Data sources</Link></>}
        </nav>
        <div className="org">
          <div className="org-h">
            <div style={{ minWidth: 0 }}>
              <div className="t">{ds.org.name}</div>
              <div className="s">{ds.org.niche} · {ds.reps.length} sales reps</div>
              <div className="s">{ds.org.profile.label} demo</div>
            </div>
            <GearButton />
          </div>
          <div className="org-f">
            {!presenter && <span className="demo">Demo workspace</span>}
            <form method="post" action="/api/logout"><button type="submit" className="signout">Sign out</button></form>
          </div>
        </div>
      </aside>

      <main>
        <div className="top">
          <div>
            <h1>{title}</h1>
            <div className="sub">{sub}</div>
          </div>
          <div className="ctrls">
            <span className="live"><span className="pulse" /><span>{ago < 5 ? 'Synced just now' : `Synced ${ago}s ago`}</span></span>
            <div className={`seg ${noRange ? 'off' : ''}`} role="group" aria-label="Date range" aria-hidden={noRange || undefined}>
              {RANGES.map(r => (
                <button key={r.id} className={r.id === range ? 'on' : ''} aria-pressed={r.id === range} title={r.label} onClick={() => setRange(r.id)} tabIndex={noRange ? -1 : undefined}>{r.short}</button>
              ))}
            </div>
          </div>
        </div>
        {allowed && !brainPage && <AskBar />}
        <section key={path + role}>
          {allowed ? children : (
            <div className="locked">
              <h2>{me.role} can&apos;t open {title}</h2>
              <p>Access is set per role, so each team sees only what its work needs. {area && `${rolesFor(ds.org.profile.roles, area).join(', ')} can see this page.`}</p>
              <Link className="sbtn pri" href={homeFor(role)}>Go to your workspace</Link>
            </div>
          )}
        </section>
        <footer className="foot"><span>Vita AI</span><span className="sample">Sample data</span></footer>
      </main>
      <DemoSettingsPanel />
    </div>
  );
}
