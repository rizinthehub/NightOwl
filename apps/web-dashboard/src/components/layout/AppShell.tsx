import { TopBar } from './TopBar';
import { VercelDemoBanner } from './VercelDemoBanner';
import { Footer } from './Footer';
import { QuotaWarningBanner } from '../banners/QuotaWarningBanner';
import { HOSTING_MODE } from '../../lib/hostingMode';
import { useStorageQuota } from '../../hooks/useStorageQuota';

export function AppShell({ children }: { children: React.ReactNode }) {
  const quota = useStorageQuota();

  function handlePurge() {
    // Purge oldest 30 days — send delete request with a date cutoff
    // For MVP, we just navigate to settings where the user can manage data
    window.location.hash = '#/settings';
  }

  return (
    <div className="min-h-screen flex flex-col bg-bg-elevated">
      {HOSTING_MODE === 'vercel' && <VercelDemoBanner />}
      <TopBar />
      <QuotaWarningBanner fraction={quota.fraction} onPurge={handlePurge} />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        {children}
      </main>
      <Footer />
    </div>
  );
}