import type { CellRenderData } from '../../charts/transforms/toHeatmapCells';

interface HeatmapCellProps {
  data: CellRenderData;
  onHover?: (data: CellRenderData | null) => void;
  reducedMotion?: boolean;
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const FORMAT_HOUR = (h: number) => {
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12} ${ampm}`;
};

export function HeatmapCell({ data, onHover, reducedMotion }: HeatmapCellProps) {
  const categoryLabel = data.dominantCategory
    ? data.dominantCategory.charAt(0) + data.dominantCategory.slice(1).toLowerCase()
    : 'mixed';

  const ariaLabel = data.totalDurationMs > 0
    ? `${DAY_NAMES[data.dayOfWeek]} ${FORMAT_HOUR(data.hourOfDay)} — ${data.label}, mostly ${categoryLabel}`
    : `${DAY_NAMES[data.dayOfWeek]} ${FORMAT_HOUR(data.hourOfDay)} — no activity`;

  return (
    <rect
      x={data.x}
      y={data.y}
      width={data.width}
      height={data.height}
      rx={3}
      fill={data.fill}
      opacity={reducedMotion ? data.opacity : data.opacity}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onMouseEnter={() => onHover?.(data)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(data)}
      onBlur={() => onHover?.(null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onHover?.(data);
        }
      }}
      className="cursor-pointer transition-opacity duration-150 hover:opacity-100 focus:opacity-100 focus:outline focus:outline-2 focus:outline-accent"
      style={reducedMotion ? { transition: 'none' } : undefined}
    />
  );
}