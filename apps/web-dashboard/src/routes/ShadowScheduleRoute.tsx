import { copy } from '../lib/copy';
import { useCurrentWeekReport } from '../hooks/useCurrentWeekReport';
import { LoadingState } from '../components/feedback/LoadingState';
import { EmptyState } from '../components/feedback/EmptyState';

export function ShadowScheduleRoute() {
  const report = useCurrentWeekReport();

  if (report === undefined) return <LoadingState label={copy.dashboard.shadow.loading} />;
  if (report === null) return <EmptyState title={copy.dashboard.shadow.empty.title} body={copy.dashboard.shadow.empty.body} />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">{copy.dashboard.shadow.hero}</h1>
      <p className="text-text-secondary text-sm mb-6">Week {report.weekStartDate} — {report.weekEndDate}</p>
      <div className="bg-bg-surface rounded-xl border border-border-default p-6 text-center text-text-muted">
        Shadow Schedule heatmaps will render here in Phase 5.
      </div>
    </div>
  );
}