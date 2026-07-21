import { copy } from '../../lib/copy';

export function VercelDemoBanner() {
  return (
    <div className="bg-accent/10 border-b border-accent/20 text-center py-2 px-4 text-sm text-accent">
      {copy.dashboard.vercelBanner}
    </div>
  );
}