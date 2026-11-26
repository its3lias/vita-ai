import { NextResponse } from 'next/server';
import { BOOKING, slotsFor } from '@/components/site/booking-config';

/*
 * Demo bookings from /book. There is no database, so each booking is sent to
 * BOOKING_WEBHOOK_URL (a Zapier, Make, Slack or Google Apps Script webhook) as JSON.
 * Without that variable the booking is refused, so nobody sees a confirmation for a booking that went nowhere.
 */
const clean = (v: unknown, max = 200) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

export async function POST(req: Request) {
  const hook = process.env.BOOKING_WEBHOOK_URL;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'The booking could not be read. Try again.' }, { status: 400 }); }

  const b = {
    name: clean(body.name, 120), email: clean(body.email, 160), company: clean(body.company, 160),
    size: clean(body.size, 40), goal: clean(body.goal, 1200), timeZone: clean(body.timeZone, 60), start: clean(body.start, 40),
  };
  if (!b.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) || !b.company || !b.size) {
    return NextResponse.json({ error: 'Fill in your name, work email, company and team size.' }, { status: 400 });
  }

  // The time must be one the calendar actually offers
  const start = new Date(b.start);
  if (isNaN(start.getTime())) return NextResponse.json({ error: 'Pick a time from the calendar.' }, { status: 400 });
  const day = new Intl.DateTimeFormat('en-US', { timeZone: BOOKING.timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(start);
  const p = Object.fromEntries(day.map(x => [x.type, x.value]));
  const offered = slotsFor(+p.year, +p.month - 1, +p.day).some(s => s.getTime() === start.getTime());
  const tooFar = start.getTime() - Date.now() > (BOOKING.daysAhead + 1) * 86400_000;
  if (!offered || tooFar) return NextResponse.json({ error: 'That time is no longer open. Pick another one.' }, { status: 409 });

  if (!hook) {
    return NextResponse.json({ error: 'Online booking is not switched on yet. Try again soon.' }, { status: 503 });
  }

  const end = new Date(start.getTime() + BOOKING.minutes * 60000);
  try {
    const res = await fetch(hook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'demo_booking', ...b, start: start.toISOString(), end: end.toISOString(), minutes: BOOKING.minutes, teamTimeZone: BOOKING.timeZone, bookedAt: new Date().toISOString() }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(String(res.status));
  } catch {
    return NextResponse.json({ error: 'The booking did not go through. Try again in a minute.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
