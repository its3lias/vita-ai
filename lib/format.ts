export const money = (v: number, compact = false) => {
  v = v || 0;
  if (!isFinite(v)) return '$0';
  if (compact && Math.abs(v) >= 1000) {
    if (Math.abs(v) >= 1e6) return '$' + (v / 1e6).toFixed(2) + 'M';
    return '$' + (v / 1000).toFixed(1) + 'K';
  }
  return '$' + Math.round(v).toLocaleString('en-US');
};
export const num = (v: number) => Math.round(v || 0).toLocaleString('en-US');
export const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);
export const fp = (v: number) => (isFinite(v) ? v : 0).toFixed(1) + '%';
export const ratio = (a: number, b: number) => (b ? a / b : 0);
export const parseDay = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const shortDate = (iso: string) => parseDay(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const longDate = (iso: string) => parseDay(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
export const monthLabel = (iso: string) => parseDay(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
export const isWeekend = (iso: string) => { const d = parseDay(iso).getDay(); return d === 0 || d === 6; };
export const initials = (name: string) => name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
