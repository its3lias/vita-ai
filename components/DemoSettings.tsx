'use client';
import { useEffect, useRef, useState } from 'react';
import { IconX } from './icons';
import { useApp } from './AppProvider';
import { defaultsFor } from '@/lib/data/demo';
import { profileFor } from '@/lib/data/profiles';
import type { DemoId } from '@/lib/types';
import { money } from '@/lib/format';

const PRESETS: Record<DemoId, { label: string; revenue: number; cash: number }[]> = {
  online: [{ label: '$50K', revenue: 58000, cash: 50000 }, { label: '$100K', revenue: 115000, cash: 100000 }, { label: '$250K', revenue: 290000, cash: 250000 }],
  smb: [{ label: '$250K', revenue: 290000, cash: 250000 }, { label: '$500K', revenue: 580000, cash: 500000 }, { label: '$1M', revenue: 1150000, cash: 1000000 }],
};

const toNum = (s: string) => Number(s.replace(/[^0-9.]/g, '')) || 0;
const fmt = (n: number) => (n ? Math.round(n).toLocaleString('en-US') : '');

export function GearButton({ className = '' }: { className?: string }) {
  const { setSettingsOpen } = useApp();
  return (
    <button className={`gear ${className}`} onClick={() => setSettingsOpen(true)} title="Demo settings" aria-label="Demo settings">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
    </button>
  );
}

export function DemoSettingsPanel() {
  const { settings, setSettings, presenter, setPresenter, settingsOpen, setSettingsOpen } = useApp();
  const [name, setName] = useState(settings.name);
  const [niche, setNiche] = useState(settings.niche);
  const [revenue, setRevenue] = useState(fmt(settings.revenue));
  const [cash, setCash] = useState(fmt(settings.cash));
  const [demo, setDemo] = useState<DemoId>(settings.demo);
  const [cloneName, setCloneName] = useState(settings.cloneName);
  const [cloneRole, setCloneRole] = useState(settings.cloneRole);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    setName(settings.name); setNiche(settings.niche); setRevenue(fmt(settings.revenue)); setCash(fmt(settings.cash));
    setDemo(settings.demo); setCloneName(settings.cloneName); setCloneRole(settings.cloneRole);
    const t = setTimeout(() => first.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSettingsOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [settingsOpen, settings, setSettingsOpen]);

  if (!settingsOpen) return null;

  const P = profileFor(demo).meta;
  const rev = toNum(revenue), csh = toNum(cash);
  const revErr = rev && (rev < P.revenueMin || rev > P.revenueMax) ? `Between ${money(P.revenueMin, true)} and ${money(P.revenueMax, true)}` : '';
  const fill = (d: DemoId) => {
    const x = defaultsFor(d);
    setDemo(d); setName(x.name); setNiche(x.niche); setRevenue(fmt(x.revenue)); setCash(fmt(x.cash)); setCloneName(x.cloneName); setCloneRole(x.cloneRole);
  };
  const cashErr = csh && rev && csh > rev ? 'Cash cannot be more than contracted revenue' : '';

  function save(e?: React.FormEvent) {
    e?.preventDefault();
    const d = defaultsFor(demo);
    setSettings({ demo, name, niche, revenue: rev || d.revenue, cash: csh || d.cash, cloneName, cloneRole });
    setSettingsOpen(false);
  }

  return (
    <div className="modal-bg" onMouseDown={e => e.target === e.currentTarget && setSettingsOpen(false)}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="ds-title" onSubmit={save}>
        <div className="modal-h">
          <h2 id="ds-title">Demo settings</h2>
          <button type="button" className="x" onClick={() => setSettingsOpen(false)} aria-label="Close"><IconX size={18} /></button>
        </div>
        <p className="modal-sub">Tailor the sample data to the prospect on this call. Saved in this browser.</p>

        <div className="field"><span className="lbl">Demo</span>
          <div className="seg demo-seg" role="group" aria-label="Demo type">
            {(['online', 'smb'] as DemoId[]).map(d => (
              <button type="button" key={d} className={demo === d ? 'on' : ''} aria-pressed={demo === d} onClick={() => demo !== d && fill(d)}>{profileFor(d).meta.label}</button>
            ))}
          </div>
          <small className="hint">Switching fills in that demo&apos;s sample business. Share it directly with <code>/dashboard?demo={demo}</code></small>
        </div>

        <div className="field"><label htmlFor="ds-name">Business name</label>
          <input id="ds-name" ref={first} value={name} onChange={e => setName(e.target.value)} placeholder={defaultsFor(demo).name} maxLength={60} /></div>
        <div className="field"><label htmlFor="ds-niche">Niche</label>
          <input id="ds-niche" value={niche} onChange={e => setNiche(e.target.value)} placeholder={demo === 'smb' ? 'B2B services, IT services, logistics...' : 'Fitness coaching, business coaching, agency...'} maxLength={60} /></div>

        <div className="frow">
          <div className="field"><label htmlFor="ds-rev">Contracted revenue a month</label>
            <div className="money-in"><span>$</span><input id="ds-rev" inputMode="numeric" value={revenue} onChange={e => setRevenue(fmt(toNum(e.target.value)))} placeholder={fmt(defaultsFor(demo).revenue)} /></div>
            {revErr && <small className="err">{revErr}</small>}</div>
          <div className="field"><label htmlFor="ds-cash">Cash collected a month</label>
            <div className="money-in"><span>$</span><input id="ds-cash" inputMode="numeric" value={cash} onChange={e => setCash(fmt(toNum(e.target.value)))} placeholder={fmt(defaultsFor(demo).cash)} /></div>
            {cashErr && <small className="err">{cashErr}</small>}</div>
        </div>
        <div className="presets">
          <span>Quick fill</span>
          {PRESETS[demo].map(p => <button type="button" key={p.label} onClick={() => { setRevenue(fmt(p.revenue)); setCash(fmt(p.cash)); }}>{p.label} cash</button>)}
        </div>

        <div className="frow">
          <div className="field"><label htmlFor="ds-clone">AI clone of</label>
            <input id="ds-clone" value={cloneName} onChange={e => setCloneName(e.target.value)} placeholder={defaultsFor(demo).cloneName} maxLength={60} /></div>
          <div className="field"><label htmlFor="ds-clone-role">Their role</label>
            <input id="ds-clone-role" value={cloneRole} onChange={e => setCloneRole(e.target.value)} placeholder={defaultsFor(demo).cloneRole} maxLength={60} /></div>
        </div>

        <label className="toggle">
          <input type="checkbox" checked={presenter} onChange={e => setPresenter(e.target.checked)} />
          <span className="sw" aria-hidden="true" />
          <span><b>Presenter mode</b><small>Hides the demo badge and speeds up the live sync log.</small></span>
        </label>

        <div className="modal-f">
          <button type="button" className="sbtn ghost" onClick={() => fill(demo)}>Reset to sample</button>
          <button type="submit" className="sbtn pri">Apply</button>
        </div>
      </form>
    </div>
  );
}
