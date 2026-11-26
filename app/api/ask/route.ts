import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const SYSTEM = `You are Vita, the AI analyst inside a company's revenue operating system.
Answer the owner's question using ONLY the data provided. Write 2 to 4 short sentences in plain conversational English.
Lead with the key number. End with one specific recommendation when it fits.
No markdown, no bullet points, no dashes used as punctuation.
If the data cannot answer the question, say exactly what is missing.`;

/**
 * Ask Vita. The browser sends the question plus a text snapshot of exactly the
 * data on screen (it is rescaled per prospect, so the server cannot rebuild it).
 * With ANTHROPIC_API_KEY set, a model answers. Without it, the route returns
 * { source: 'rules' } and the browser uses its built-in answer, so the demo
 * needs no environment variables.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { question?: string; context?: string };
  const q = (body.question || '').trim().slice(0, 500);
  const context = (body.context || '').slice(0, 16000);
  if (!q) return NextResponse.json({ error: 'Ask a question.' }, { status: 400 });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || !context) return NextResponse.json({ source: 'rules' });

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
        max_tokens: 400,
        system: SYSTEM,
        messages: [{ role: 'user', content: `DATA:\n${context}\n\nQUESTION: ${q}` }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic API ${res.status}: ${await res.text()}`);
    const json = (await res.json()) as { content?: { type: string; text?: string }[] };
    const answer = (json.content || []).filter(b => b.type === 'text').map(b => b.text).join('').replace(/\s*[\u2013\u2014]\s*/g, ', ').trim();
    return NextResponse.json(answer ? { answer, source: 'model' } : { source: 'rules' });
  } catch (err) {
    console.error('[vita] ask failed', err);
    return NextResponse.json({ source: 'rules' });
  }
}
