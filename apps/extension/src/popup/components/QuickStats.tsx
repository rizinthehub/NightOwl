import { useQuickStats, type QuickStatsData } from '../hooks/useQuickStats';

function formatDuration(ms: number): string {
  if (ms < 60000) return `${Math.floor(ms / 1000)}s`;
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

function formatCategorySplit(data: QuickStatsData) {
  const total = data.categorySplit.PRODUCTIVE + data.categorySplit.EXPLORATORY + data.categorySplit.ESCAPIST;
  if (total === 0) return null;

  return (
    <div className="space-y-2 mt-3">
      {(['PRODUCTIVE', 'EXPLORATORY', 'ESCAPIST'] as const).map((cat) => {
        const pct = total > 0 ? Math.round((data.categorySplit[cat] / total) * 100) : 0;
        const colors: Record<string, string> = {
          PRODUCTIVE: 'bg-category-productive',
          EXPLORATORY: 'bg-category-exploratory',
          ESCAPIST: 'bg-category-escapist',
        };
        const labels: Record<string, string> = {
          PRODUCTIVE: 'Productive',
          EXPLORATORY: 'Exploratory',
          ESCAPIST: 'Escapist',
        };
        return (
          <div key={cat} className="flex items-center gap-2">
            <span className={`text-xs w-20 text-text-muted`}>{labels[cat]}</span>
            <div className="flex-1 h-2 bg-surface-inset rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${colors[cat]}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs text-text-muted w-8 text-right">{pct}%</span>
          </div>
        );
      })}
    </div>
  );
}

export function QuickStats({
  scope,
  trackingEnabled,
}: {
  scope: 'today' | 'thisWeek' | 'lastWeek';
  trackingEnabled: boolean;
}) {
  const { data, loading } = useQuickStats(scope);

  if (!trackingEnabled) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <p className="text-sm text-text-muted text-center">Tracking is paused. Turn it on to see stats.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <p className="text-sm text-text-muted">Loading...</p>
      </div>
    );
  }

  if (!data || data.todayTotalVisits === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <p className="text-sm text-text-muted text-center">
          No data yet. Browse some sites and come back!
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 py-3 space-y-3">
      {/* Current time window */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-text-muted">Current window</span>
        <span className="px-2 py-0.5 rounded-full bg-accent-mint/10 text-accent-mint text-xs font-medium">
          {data.currentTimeWindow}
        </span>
      </div>

      {/* Total stats */}
      <div className="flex items-baseline gap-1">
        <span className="text-xl font-bold text-text-primary">{data.todayTotalVisits}</span>
        <span className="text-xs text-text-muted">visits ·</span>
        <span className="text-sm text-text-secondary ml-1">
          {formatDuration(data.todayTotalDurationMs)} tracked
        </span>
      </div>

      {/* Category split */}
      {formatCategorySplit(data)}

      {/* Top domains */}
      {data.topDomainsToday.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <span className="text-xs text-text-muted">Top domains</span>
          {data.topDomainsToday.map((d) => (
            <div key={d.domain} className="flex items-center justify-between">
              <span className="text-xs font-mono text-text-primary truncate max-w-[200px]">
                {d.domain}
              </span>
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    d.category === 'PRODUCTIVE'
                      ? 'bg-category-productive'
                      : d.category === 'EXPLORATORY'
                      ? 'bg-category-exploratory'
                      : 'bg-category-escapist'
                  }`}
                />
                <span className="text-xs text-text-muted">{formatDuration(d.durationMs)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}