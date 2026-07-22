import type { CellRenderData } from '../../charts/transforms/toHeatmapCells';
import { CATEGORY_COLORS } from '../../charts/d3/colorMap';
import { formatDuration } from '../../lib/utils';
import type { BehaviorCategory } from 'nightowl-shared-types';

interface HeatmapTooltipProps {
  data: CellRenderData;
  position: { x: number; y: number };
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function HeatmapTooltip({ data, position }: HeatmapTooltipProps) {
  const formatHour = (h: number) => {
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12} ${ampm}`;
  };

  return (
    <div
      className="fixed z-50 bg-bg-sunken border border-border-default rounded-lg shadow-xl p-3 pointer-events-none"
      style={{
        left: position.x + 12,
        top: position.y - 10,
        minWidth: 180,
      }}
    >
      <div className="text-xs text-text-muted mb-1">
        {DAY_NAMES[data.dayOfWeek]} · {formatHour(data.hourOfDay)}
      </div>
      <div className="text-sm font-semibold text-text-primary mb-1.5">
        {formatDuration(data.totalDurationMs)}
      </div>
      {data.visitCount > 0 && (
        <div className="text-xs text-text-secondary mb-2">
          {data.visitCount} visit{data.visitCount !== 1 ? 's' : ''}
        </div>
      )}
      {data.topDomains.length > 0 && (
        <div className="space-y-1">
          {data.topDomains.slice(0, 3).map((domain) => (
            <div key={domain} className="text-xs text-text-secondary flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: data.dominantCategory ? CATEGORY_COLORS[data.dominantCategory] : '#818cf8' }} />
              {domain}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}