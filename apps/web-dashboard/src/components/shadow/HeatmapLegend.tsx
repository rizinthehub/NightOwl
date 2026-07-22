import { CATEGORY_COLORS } from '../../charts/d3/colorMap';
import type { BehaviorCategory } from 'nightowl-shared-types';

const LABELS: Record<BehaviorCategory, string> = {
  PRODUCTIVE: 'Productive',
  EXPLORATORY: 'Exploratory',
  ESCAPIST: 'Escapist',
};

export function HeatmapLegend() {
  return (
    <div className="flex items-center gap-4 mt-3">
      {(Object.keys(CATEGORY_COLORS) as BehaviorCategory[]).map((cat) => (
        <div key={cat} className="flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-sm"
            style={{ backgroundColor: CATEGORY_COLORS[cat] }}
          />
          <span className="text-xs text-text-muted">{LABELS[cat]}</span>
        </div>
      ))}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-text-muted">Less</span>
        <div className="flex gap-0.5">
          {[0.15, 0.35, 0.55, 0.75, 1].map((opacity, i) => (
            <span
              key={i}
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: '#818cf8', opacity }}
            />
          ))}
        </div>
        <span className="text-xs text-text-muted">More</span>
      </div>
    </div>
  );
}