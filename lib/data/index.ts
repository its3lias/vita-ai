import type { Dataset, DemoSettings } from '../types';
import { buildDemoDataset, cleanSettings, type Calibration } from './demo';

/**
 * Single entry point for dashboard data.
 *
 * Returns the seeded demo dataset, rescaled to the prospect typed into the
 * demo settings panel. To go live, add a source that reads the rollup views
 * in supabase/schema.sql (v_campaign_daily, v_rep_daily) and returns the same
 * Dataset shape. Nothing in the UI needs to change, because every page only
 * talks to this function and lib/metrics.ts.
 */
let cache: { key: string; ds: Dataset } | null = null;
const CALIB = 'vita.calibration';

export function getDataset(settings?: Partial<DemoSettings>): Dataset {
  const s = cleanSettings(settings);
  const today = new Date();
  const key = JSON.stringify(s) + today.toDateString();
  if (cache?.key === key) return cache.ds;

  // Calibrating takes a few hundred ms; the browser remembers the result for today and these settings.
  let known: Calibration | null = null;
  try { const saved = JSON.parse(localStorage.getItem(CALIB) || 'null'); if (saved?.key === key) known = saved.c; } catch { /* no storage */ }
  const ds = buildDemoDataset(s, today, undefined, c => {
    try { localStorage.setItem(CALIB, JSON.stringify({ key, c })); } catch { /* no storage */ }
  }, known);
  cache = { key, ds };
  return ds;
}
