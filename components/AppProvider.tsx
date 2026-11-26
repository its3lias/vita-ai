'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getDataset } from '@/lib/data';
import { DEFAULT_SETTINGS, cleanSettings, defaultsFor } from '@/lib/data/demo';
import { rangeById, type RangeId } from '@/lib/range';
import type { AttributionModel, Dataset, DemoSettings } from '@/lib/types';

interface Ctx {
  ds: Dataset;
  range: RangeId;
  days: number;
  setRange: (r: RangeId) => void;
  model: AttributionModel;
  setModel: (m: AttributionModel) => void;
  settings: DemoSettings;
  setSettings: (s: DemoSettings) => void;
  presenter: boolean;
  setPresenter: (on: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  /** Who the viewer is signed in as; decides which pages they can open */
  role: string;
  setRole: (r: string) => void;
}
const AppCtx = createContext<Ctx | null>(null);

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked: keep in memory */ } };

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Everything is built on the client after mount, so server HTML and the browser never disagree about "today".
  const [ready, setReady] = useState(false);
  const [settings, setSettingsState] = useState<DemoSettings>(DEFAULT_SETTINGS);
  const [presenter, setPresenterState] = useState(false);
  const [range, setRangeState] = useState<RangeId>('30d');
  const [model, setModel] = useState<AttributionModel>('last');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [roleState, setRoleState] = useState('Leadership');

  useEffect(() => {
    let savedSettings: DemoSettings | null = null;
    try { const s = read('vita.settings'); if (s) savedSettings = cleanSettings(JSON.parse(s)); } catch { /* bad JSON: defaults */ }
    // ?demo=online or ?demo=smb picks the demo; the prospect's savedSettings details are kept if it is the same demo
    let demoParam: string | null = null;
    try { demoParam = new URLSearchParams(location.search).get('demo'); } catch { /* ignore */ }
    if (demoParam === 'online' || demoParam === 'smb') {
      if (!savedSettings || savedSettings.demo !== demoParam) { savedSettings = defaultsFor(demoParam); write('vita.settings', JSON.stringify(savedSettings)); }
    }
    if (savedSettings) setSettingsState(savedSettings);
    setPresenterState(read('vita.presenter') === '1');
    // A shared demo link always opens with full access; otherwise keep the last role picked
    const savedRole = demoParam === 'online' || demoParam === 'smb' ? null : read('vita.role');
    if (savedRole) setRoleState(savedRole); else write('vita.role', 'Leadership');
    // ?range= in the URL wins over the last range the viewer picked
    let fromUrl: string | null = null;
    try { fromUrl = new URLSearchParams(location.search).get('range'); } catch { /* ignore */ }
    const saved = fromUrl || read('vita.range');
    if (saved) setRangeState(rangeById(saved).id);
    setReady(true);
  }, []);

  const setRange = useCallback((r: RangeId) => { setRangeState(r); write('vita.range', r); }, []);
  const setSettings = useCallback((s: DemoSettings) => { const c = cleanSettings(s); setSettingsState(c); write('vita.settings', JSON.stringify(c)); }, []);
  const setPresenter = useCallback((on: boolean) => { setPresenterState(on); write('vita.presenter', on ? '1' : '0'); }, []);

  const setRole = useCallback((r: string) => { setRoleState(r); write('vita.role', r); }, []);

  const ds = useMemo(() => (ready ? getDataset(settings) : null), [ready, settings]);
  // A role that does not exist in this demo (for example Coaching in the SMB demo) falls back to Leadership
  const role = ds && ds.org.profile.roles.includes(roleState) ? roleState : 'Leadership';

  const value = useMemo(() => (ds ? {
    ds, range, days: rangeById(range).days, setRange, model, setModel,
    settings, setSettings, presenter, setPresenter, settingsOpen, setSettingsOpen, role, setRole,
  } : null), [ds, range, model, settings, presenter, settingsOpen, role, setRange, setSettings, setPresenter, setRole]);

  if (!value) return <div className="boot"><div className="logo">V</div></div>;
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp must be used inside <AppProvider>');
  return c;
}

/** Reads the theme tokens so charts follow light/dark mode. */
export function useColors() {
  const read = () => {
    if (typeof window === 'undefined') return {} as Record<string, string>;
    const cs = getComputedStyle(document.documentElement);
    const names = ['--red', '--redsoft', '--faint', '--muted', '--line', '--fg', '--panel2', '--green', '--c-ads', '--c-coldemail', '--c-email', '--c-calls', '--c-dms'];
    return Object.fromEntries(names.map(n => [n, cs.getPropertyValue(n).trim()]));
  };
  const [c, setC] = useState<Record<string, string>>(read);
  useEffect(() => {
    setC(read());
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const on = () => setC(read());
    mq.addEventListener('change', on);
    const mo = new MutationObserver(on);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { mq.removeEventListener('change', on); mo.disconnect(); };
  }, []);
  return c;
}
