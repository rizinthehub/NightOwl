import { TopBar } from './TopBar';
import { VercelDemoBanner } from './VercelDemoBanner';
import { Footer } from './Footer';
import { HOSTING_MODE } from '../../lib/hostingMode';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-bg-elevated">
      {HOSTING_MODE === 'vercel' && <VercelDemoBanner />}
      <TopBar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        {children}
      </main>
      <Footer />
    </div>
  );
}