/* Booking rules for the demo calendar. Hours are the team's own, in its time zone; visitors see them in theirs.
   Change these to match the real calendar. */
export const BOOKING = {
  /** The team's time zone. Slots are generated here, then shown in the visitor's zone. */
  timeZone: 'America/New_York',
  /** Weekdays only, first and last start time (24h), in the team's zone */
  startHour: 9,
  endHour: 17,
  /** Length of a demo call, minutes */
  minutes: 30,
  /** How far ahead people can book, days */
  daysAhead: 28,
  /** No slots sooner than this many hours from now */
  noticeHours: 4,
};

/** UTC time of a wall-clock time in a time zone (two passes to settle daylight saving edges) */
export function zonedToUtc(y: number, m: number, d: number, h: number, min: number, tz: string) {
  const asUtc = Date.UTC(y, m, d, h, min);
  const offset = (ms: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - ms;
  };
  let t = asUtc - offset(asUtc);
  t = asUtc - offset(t);
  return new Date(t);
}

/** Every open slot on one calendar day (team's date), as UTC instants */
export function slotsFor(y: number, m: number, d: number, now = Date.now()) {
  const day = new Date(Date.UTC(y, m, d)).getUTCDay();
  if (day === 0 || day === 6) return [];
  const out: Date[] = [];
  for (let h = BOOKING.startHour; h < BOOKING.endHour; h++) {
    for (let min = 0; min < 60; min += BOOKING.minutes) {
      const t = zonedToUtc(y, m, d, h, min, BOOKING.timeZone);
      if (t.getTime() - now >= BOOKING.noticeHours * 3600_000) out.push(t);
    }
  }
  return out;
}
