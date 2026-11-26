/*
 * A simple shared-password sign-in for the demo. Not user accounts: everyone
 * who has the demo password gets in. Set DEMO_PASSWORD in Vercel to change it;
 * the fallback lives in .env.example. Works in the edge middleware and in routes.
 */
export const SESSION_COOKIE = 'vita_session';
export const USER_COOKIE = 'vita_user';
const FALLBACK_PASSWORD = 'vita-demo-2026';

/** Spaces and line breaks around the value are ignored: a password pasted into Vercel often picks up a trailing newline */
export const demoPassword = () => (process.env.DEMO_PASSWORD || '').trim() || FALLBACK_PASSWORD;

/** Compare what was typed with the demo password, ignoring spaces around it (mobile keyboards and autofill add them) */
export const passwordMatches = (typed: string) => typed.trim() === demoPassword();

/** The cookie holds a hash of the password, so changing the password signs everyone out */
export async function sessionToken(password = demoPassword()) {
  const data = new TextEncoder().encode(`vita-session:${password}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}

/** Only allow redirects back into this site after sign-in */
export const safeNext = (next: string | null | undefined) =>
  next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/login') ? next : '/dashboard';
