import type { Metadata } from 'next';
import { AppProvider } from '@/components/AppProvider';
import { Shell } from '@/components/Shell';

// The demo workspace sits behind the sign-in (see middleware.ts) and stays out of search
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <Shell>{children}</Shell>
    </AppProvider>
  );
}
