import './globals.css';
import type { Metadata, Viewport } from 'next';
import { AppProvider } from '@/components/AppProvider';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = {
  title: { default: 'Vita AI', template: '%s · Vita AI' },
  description: 'Vita AI turns everything your company knows into a private AI your whole team can ask, plus AI clones and a CRM.',
  robots: { index: false, follow: false },
  openGraph: { title: 'Vita AI', description: 'Your company\'s AI brain, AI clones and CRM.' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: dark)', color: '#0a0a0b' }, { media: '(prefers-color-scheme: light)', color: '#f5f5f3' }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          <Shell>{children}</Shell>
        </AppProvider>
      </body>
    </html>
  );
}
