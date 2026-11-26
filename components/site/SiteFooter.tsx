import Link from 'next/link';
import { BOOK, PAGES } from './site-data';

/** The closing call to action and the footer, shared by every site page */
export function SiteClose({ title, line }: { title: string; line: string }) {
  return (
    <section className="s-end">
      <h2>{title}</h2>
      <p>{line}</p>
      <div className="s-ctas"><a href={BOOK} className="sbtn pri">Book a demo</a><Link href="/login" className="sbtn">Open the live demo</Link></div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="s-foot">
      <div className="s-foot-top">
        <Link href="/" className="s-brand"><span className="logo">V</span>Vita AI</Link>
        <nav aria-label="Footer">
          {PAGES.map(p => <Link key={p.href} href={p.href}>{p.label}</Link>)}
          <Link href="/login">Sign in</Link>
        </nav>
      </div>
      <div className="s-foot-legal">
        <span>© {new Date().getFullYear()} Vita AI</span>
        <span>Tool names and logos are trademarks of their owners. Icons via Simple Icons.</span>
      </div>
    </footer>
  );
}
