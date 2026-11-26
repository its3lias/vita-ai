'use client';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Card, Kpi } from '@/components/ui';
import { initials, num } from '@/lib/format';
import type { Connector } from '@/lib/types';

/*
 * In the demo, syncing and the extraction log are simulated on the client.
 * Wire these to POST /api/sync/[connector] and the sync_runs table when the
 * connectors in lib/connectors are implemented.
 */
interface LogLine { id: number; t: Date; src: string; msg: string }
type Conn = Connector & { busy?: boolean };

const rint = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const PROSPECTS = ['Jordan M.', 'Kayla R.', 'Chris T.', 'Priya S.', 'Mateo L.', 'Hannah K.', 'Devon W.', 'Sam O.'];

export default function Sources() {
  const { ds, presenter } = useApp();
  const setters = ds.reps.filter(r => r.role === 'setter').map(r => r.name);
  const closers = ds.reps.filter(r => r.role === 'closer').map(r => r.name);
  const [conns, setConns] = useState<Conn[]>(() => ds.connectors.map(c => ({ ...c })));
  const [log, setLog] = useState<LogLine[]>([]);
  const [url, setUrl] = useState('');
  const [what, setWhat] = useState('');
  const [note, setNote] = useState('Vita checks the page on a schedule, extracts the fields you describe and maps them to the right rep and channel.');
  const idRef = useRef(0);

  const templates: (() => [string, string])[] = ds.org.profile.id === 'smb' ? [
    () => ['QuickBooks', `matched ${rint(1, 4)} payments to HubSpot deals`],
    () => ['LinkedIn Ads', `pulled spend for 2 campaigns, $${rint(120, 480)} since last sync`],
    () => ['Google Ads', `pulled spend for 2 campaigns, $${rint(90, 360)} since last sync`],
    () => ['Apollo', `${rint(4, 18)} new replies classified, ${rint(1, 4)} positive, routed to ${pick(setters)}`],
    () => ['Salesloft', `${rint(20, 60)} dials synced to ${pick(setters)}, ${rint(2, 8)} connects`],
    () => ['Gong', `transcribed discovery call with ${pick(PROSPECTS)}, objection tagged: ${pick(['budget', 'timing', 'incumbent vendor', 'security review'])}`],
    () => ['HubSpot', `${rint(2, 9)} meetings updated (held / no-show), ${rint(1, 3)} deals moved stage`],
    () => ['Slack', `${rint(3, 12)} new messages indexed from #deal-desk for the Brain`],
    () => ['Vita', `flagged ${rint(2, 6)} duplicate LinkedIn leads, removed from cost per lead`],
  ] : [
    () => ['Google Drive', `re-indexed ${rint(1, 4)} SOPs and program docs for the Brain`],
    () => ['Stripe', `matched ${rint(1, 4)} charges to GHL contacts`],
    () => ['Meta Ads', `pulled spend for 3 campaigns, $${rint(18, 64)} since last sync`],
    () => ['Instantly', `${rint(3, 12)} new replies classified, ${rint(1, 3)} positive`],
    () => ['Close', `${rint(20, 60)} dials synced to ${pick(setters)}, ${rint(2, 8)} connects`],
    () => ['Fathom', `transcribed discovery call with ${pick(PROSPECTS)}, objection tagged: ${pick(['price', 'timing', 'spouse', 'trust'])}`],
    () => ['GoHighLevel', `${rint(2, 9)} appointments updated (show / no-show)`],
    () => ['Calendly', `new booking: ${pick(PROSPECTS)} with ${pick(closers)}`],
    () => ['Instagram', `${rint(4, 15)} DM threads scanned, ${rint(1, 3)} marked qualified`],
    () => ['Vita', `flagged ${rint(2, 6)} duplicate Meta leads, removed from cost per lead`],
  ];
  const push = (src: string, msg: string, t = new Date()) => setLog(l => [{ id: idRef.current++, t, src, msg }, ...l].slice(0, 80));

  useEffect(() => {
    let t0 = Date.now();
    const seed: LogLine[] = Array.from({ length: 12 }, () => { t0 -= rint(20, 90) * 1000; const [src, msg] = pick(templates)(); return { id: idRef.current++, t: new Date(t0), src, msg }; });
    setLog(seed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const step = presenter ? 1500 : 3000;
    const t = setInterval(() => {
      if (document.hidden) return;
      const [src, msg] = pick(templates)();
      push(src, msg);
      setConns(cs => cs.map(c => c.connected ? { ...c, lastSyncSecondsAgo: c.name === src ? 0 : (c.lastSyncSecondsAgo || 0) + step / 1000, records: c.name === src ? c.records + rint(1, 25) : c.records } : c));
    }, step);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presenter]);

  function act(i: number) {
    const c = conns[i];
    const connecting = !c.connected;
    setConns(cs => cs.map((x, j) => (j === i ? { ...x, busy: true } : x)));
    setTimeout(() => {
      setConns(cs => cs.map((x, j) => (j === i ? { ...x, busy: false, connected: true, lastSyncSecondsAgo: 0, records: x.connected ? x.records + rint(5, 60) : rint(400, 5200) } : x)));
      push(c.name, connecting ? 'connected, historical backfill complete' : 'manual sync complete');
    }, connecting ? 2200 : 1400);
  }

  function extract() {
    if (!url.trim()) { setNote('Add a URL first.'); return; }
    let host = url.trim();
    try { host = new URL(/^https?:/.test(host) ? host : 'https://' + host).hostname; } catch { /* keep raw */ }
    const item: Conn = { id: 'custom-' + Date.now(), name: 'Custom · ' + host, pulls: what || 'Custom fields', color: '#e8293b', connected: false, records: 0, lastSyncSecondsAgo: null, busy: true };
    setConns(cs => [item, ...cs]);
    setNote(`Extraction job created for ${host}. Mapping fields...`);
    setUrl(''); setWhat('');
    setTimeout(() => {
      const rows = rint(30, 240);
      setConns(cs => cs.map(x => (x.id === item.id ? { ...x, busy: false, connected: true, records: rows, lastSyncSecondsAgo: 0 } : x)));
      setNote(`Live. Vita will re-check ${host} every 3 minutes.`);
      push(item.name, `extractor live, ${rows} rows mapped`);
    }, 2600);
  }

  const on = conns.filter(c => c.connected).length;
  const ago = (s: number | null) => (s === null ? "never" : s < 60 ? `${Math.round(s)}s ago` : `${Math.floor(s / 60)}m ago`);

  return (
    <>
      <div className="kpis">
        <Kpi label="Sources connected" value={`${on} of ${conns.length}`} />
        <Kpi label="Records synced" value={num(conns.reduce((s, c) => s + c.records, 0))} />
        <Kpi label="Sync interval" value="Every 3 min" />
        <Kpi label="Manual entry needed" value="0 fields" />
      </div>

      <div className="g2">
        <Card title="Live extraction log" meta="Vita pulls, cleans and matches data on its own">
          <div className="log" aria-live="polite">
            {log.map(l => <div key={l.id}><time>{l.t.toLocaleTimeString('en-US', { hour12: false })}</time><span><b>{l.src}</b> {l.msg}</span></div>)}
          </div>
        </Card>
        <Card title="Custom extractor" meta="For anything without an integration">
          <div className="field"><label htmlFor="xurl">Page, portal or sheet URL</label><input id="xurl" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://app.yourtool.com/reports" /></div>
          <div className="field"><label htmlFor="xwhat">What should Vita pull?</label><textarea id="xwhat" value={what} onChange={e => setWhat(e.target.value)} placeholder={`Daily ${ds.org.profile.labels.setter} EOD numbers: dials, conversations, booked calls`} /></div>
          <button className="sbtn pri" onClick={extract}>Start extraction</button>
          <p className="note">{note}</p>
        </Card>
      </div>

      <div className="srcgrid">
        {conns.map((c, i) => (
          <div className="conn" key={c.id}>
            <div className="h">
              <div className="mono-t">{initials(c.name.replace(/[^A-Za-z ]/g, ''))}<i style={{ background: c.color }} /></div>
              <div style={{ minWidth: 0 }}><div className="n">{c.name}</div><div className="w">{c.pulls}</div></div>
            </div>
            <div className="f">
              <span>{c.connected ? `${num(c.records)} records · ${ago(c.lastSyncSecondsAgo)}` : 'Pulls automatically once connected'}</span>
              {c.busy ? <span className="st sync">Syncing</span> : c.connected ? <span className="st on">Live</span> : <span className="st off">Not connected</span>}
            </div>
            <div>
              {c.busy ? <button className="sbtn" disabled><span className="spin" />{c.connected ? 'Syncing' : 'Connecting'}</button>
                : c.connected ? <button className="sbtn" onClick={() => act(i)}>Sync now</button>
                : <button className="sbtn" onClick={() => act(i)}>Connect</button>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
