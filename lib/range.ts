export const RANGES = [
  { id: '1d', label: 'Day', short: 'Day', days: 1 },
  { id: '7d', label: 'Week', short: 'Week', days: 7 },
  { id: '30d', label: 'Month', short: 'Month', days: 30 },
  { id: '90d', label: 'Quarter', short: 'Quarter', days: 90 },
  { id: '180d', label: '180 days', short: '180D', days: 180 },
  { id: '365d', label: 'Year', short: 'Year', days: 365 },
] as const;

export type RangeId = (typeof RANGES)[number]['id'];
export const rangeById = (id: string) => RANGES.find(r => r.id === id) || RANGES[2];
export const priorLabel = (days: number) => (days === 1 ? 'vs yesterday' : `vs prior ${days}d`);
