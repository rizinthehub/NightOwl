import type { WeeklyReport, BehaviorCategory, TimeWindow } from 'nightowl-shared-types';
import { CATEGORY_COLORS } from '../../charts/d3/colorMap';
import { formatDuration } from '../../lib/utils';
import { Card } from '../ui/Card';

interface WeeklyReportCardsProps {
  report: WeeklyReport;
}

const TIME_WINDOW_LABELS: Record<TimeWindow, string> = {
  MORNING: 'Morning',
  AFTERNOON: 'Afternoon',
  EVENING: 'Evening',
  NIGHT: 'Night',
};

const CATEGORY_LABELS: Record<BehaviorCategory, string> = {
  PRODUCTIVE: 'Productive',
  EXPLORATORY: 'Exploratory',
  ESCAPIST: 'Escapist',
};

export function WeeklyReportCards({ report }: WeeklyReportCardsProps) {
  return (
    <div className="mt-8">
      <h2 className="text-lg font-semibold text-text-primary mb-4">Weekly Report</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Category Split */}
        <Card>
          <div className="text-xs text-text-muted mb-2">Category Split</div>
          {(['PRODUCTIVE', 'EXPLORATORY', 'ESCAPIST'] as BehaviorCategory[]).map((cat) => {
            const total = Object.values(report.categoryTotals).reduce((s, v) => s + v, 0);
            const pct = total > 0 ? Math.round((report.categoryTotals[cat] / total) * 100) : 0;
            return (
              <div key={cat} className="mb-2">
                <div className="flex items-center justify-between text-xs mb-0.5">
                  <span className="text-text-secondary">{CATEGORY_LABELS[cat]}</span>
                  <span className="text-text-primary font-medium">{pct}%</span>
                </div>
                <div className="h-1.5 bg-bg-elevated rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ backgroundColor: CATEGORY_COLORS[cat], width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </Card>

        {/* Top Domains */}
        <Card>
          <div className="text-xs text-text-muted mb-2">Top Domains</div>
          {report.topDomainsOverall.slice(0, 5).map((d) => (
            <div key={d.domain} className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-text-secondary truncate mr-2">{d.domain}</span>
              <span className="text-text-primary font-medium shrink-0">{formatDuration(d.durationMs)}</span>
            </div>
          ))}
        </Card>

        {/* Time Windows */}
        <Card>
          <div className="text-xs text-text-muted mb-2">Time Windows</div>
          {(['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT'] as TimeWindow[]).map((tw) => (
            <div key={tw} className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-text-secondary">{TIME_WINDOW_LABELS[tw]}</span>
              <span className="text-text-primary font-medium">{formatDuration(report.timeWindowTotals[tw])}</span>
            </div>
          ))}
        </Card>

        {/* Day / Night Split */}
        <Card>
          <div className="text-xs text-text-muted mb-2">Day / Night</div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-text-secondary">Day Self</span>
            <span className="text-text-primary font-medium">{formatDuration(report.daySelfNightSelfSplit.daySelfDurationMs)}</span>
          </div>
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-text-secondary">Night Self</span>
            <span className="text-text-primary font-medium">{formatDuration(report.daySelfNightSelfSplit.nightSelfDurationMs)}</span>
          </div>
          <div className="h-2 bg-bg-elevated rounded-full overflow-hidden flex">
            <div
              className="h-full bg-category-productive"
              style={{ width: `${report.daySelfNightSelfSplit.ratioDayToNight * 100}%` }}
            />
            <div
              className="h-full bg-category-escapist"
              style={{ width: `${(1 - report.daySelfNightSelfSplit.ratioDayToNight) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-text-muted mt-1">
            <span>Day</span>
            <span>Night</span>
          </div>
        </Card>
      </div>
    </div>
  );
}