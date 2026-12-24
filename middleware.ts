import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, sessionToken } from '@/lib/auth';

// The marketing site and sign-in are public; everything else is the demo and needs the session cookie.
const PUBLIC = ['/', '/clones', '/use-cases', '/how-it-works', '/security', '/faq', '/book', '/login', '/api/login', '/api/logout', '/api/book'];

export async function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // Old share links like /?demo=smb now open the demo at /dashboard
  if (pathname === '/' && searchParams.get('demo')) {
    const url = req.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }
  if (PUBLIC.includes(pathname)) return NextResponse.next();

  const ok = req.cookies.get(SESSION_COOKIE)?.value === (await sessionToken());
  if (ok) return NextResponse.next();

  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  url.searchParams.set('next', pathname + req.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next.js internals and static files
  matcher: ['/((?!_next/|icon.svg|favicon.ico|robots.txt|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|mp4)$).*)'],
};
