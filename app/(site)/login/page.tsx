import type { Metadata } from 'next';
import Link from 'next/link';
import { safeNext } from '@/lib/auth';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  email: 'Enter your work email to continue.',
  password: 'That password is not right. Check the one your Vita contact sent you.',
};

export default function Login({ searchParams }: { searchParams: { next?: string; error?: string; email?: string } }) {
  const next = safeNext(searchParams.next);
  const error = searchParams.error ? ERRORS[searchParams.error] : null;
  return (
    <main className="login">
      <Link href="/" className="s-brand"><span className="logo">V</span>Vita AI</Link>
      <form className="login-box" method="post" action="/api/login">
        <h1>Sign in to the demo</h1>
        <p>A live workspace with sample data: the Company Brain, AI clones, the AI team and the CRM.</p>
        <input type="hidden" name="next" value={next} />
        <div className="field"><label htmlFor="email">Work email</label>
          <input id="email" name="email" type="email" autoComplete="email" autoCapitalize="off" spellCheck={false} required defaultValue={searchParams.email || ''} autoFocus={!searchParams.email} />
        </div>
        <div className="field"><label htmlFor="password">Demo password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" autoCapitalize="off" autoCorrect="off" spellCheck={false} required autoFocus={!!searchParams.email} aria-invalid={searchParams.error === 'password' || undefined} aria-describedby={error ? 'login-err' : undefined} />
        </div>
        {error && <p className="login-err" id="login-err" role="alert">{error}</p>}
        <button className="sbtn pri" type="submit">Sign in</button>
        <small>No password yet? <a href="/book">Book a demo</a> and we will send one.</small>
      </form>
    </main>
  );
}
