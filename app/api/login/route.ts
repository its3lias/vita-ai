import { NextResponse } from 'next/server';
import { SESSION_COOKIE, USER_COOKIE, passwordMatches, safeNext, sessionToken } from '@/lib/auth';

export async function POST(req: Request) {
  const form = await req.formData();
  const email = String(form.get('email') || '').trim().slice(0, 120);
  const password = String(form.get('password') || '');
  const next = safeNext(String(form.get('next') || ''));
  const base = new URL(req.url);

  if (!email || !passwordMatches(password)) {
    const back = new URL('/login', base);
    back.searchParams.set('error', email ? 'password' : 'email');
    back.searchParams.set('next', next);
    if (email) back.searchParams.set('email', email);
    return NextResponse.redirect(back, 303);
  }

  const res = NextResponse.redirect(new URL(next, base), 303);
  const opts = { path: '/', sameSite: 'lax' as const, secure: base.protocol === 'https:', maxAge: 60 * 60 * 24 * 14 };
  res.cookies.set(SESSION_COOKIE, await sessionToken(), { ...opts, httpOnly: true });
  res.cookies.set(USER_COOKIE, email, opts);
  return res;
}
