'use client';
/* Site header: the five section pages, sign in, and the one main action. On a phone the links move into a full-screen menu. */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BOOK, PAGES } from './site-data';

export function SiteNav() {
  const path = usePathname() || '/';
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    document.documentElement.classList.toggle('s-menu-open', open);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [open]);
  return (
    <header className="s-nav">
      <Link href="/" className="s-brand" aria-label="Vita AI home"><span className="logo">V</span>Vita AI</Link>
      <nav aria-label="Pages" className="s-nav-links">
        {PAGES.map(p => <Link key={p.href} href={p.href} aria-current={path === p.href ? 'page' : undefined}>{p.label}</Link>)}
      </nav>
      <div className="s-nav-r">
        <Link href="/login" className="s-link s-hide-m">Sign in</Link>
        <a href={BOOK} className="sbtn pri s-hide-m">Book a demo</a>
        <button className="s-menu-btn" aria-expanded={open} aria-controls="s-menu" onClick={() => setOpen(o => !o)}>
          <span aria-hidden="true" /><span className="sr">{open ? 'Close menu' : 'Open menu'}</span>
        </button>
      </div>
      <div id="s-menu" className="s-menu" hidden={!open}>
        {PAGES.map(p => <Link key={p.href} href={p.href} aria-current={path === p.href ? 'page' : undefined}>{p.label}</Link>)}
        <Link href="/login">Sign in</Link>
        <a href={BOOK} className="sbtn pri">Book a demo</a>
      </div>
    </header>
  );
}
