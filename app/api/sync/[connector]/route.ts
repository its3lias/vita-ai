import { NextResponse } from 'next/server';
import { connectorById } from '@/lib/connectors';

export const dynamic = 'force-dynamic';

/** POST /api/sync/stripe  { "orgId": "...", "since": "2026-11-01" }. Call it from a cron (e.g. Vercel Cron every 15 min). */
export async function POST(req: Request, { params }: { params: { connector: string } }) {
  const c = connectorById(params.connector);
  if (!c) return NextResponse.json({ error: `Unknown connector "${params.connector}"` }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { orgId?: string; since?: string };
  if (!body.orgId) return NextResponse.json({ error: 'orgId is required' }, { status: 400 });
  const since = body.since ? new Date(body.since) : new Date(Date.now() - 24 * 3600 * 1000);
  try {
    return NextResponse.json(await c.sync(body.orgId, since));
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 501 });
  }
}
