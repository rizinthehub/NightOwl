import { useState } from 'react';
import type { HeatmapMatrix } from 'nightowl-shared-types';
import { NIGHT_SELF_HOURS } from 'nightowl-shared-types';
import { createDayScale, createHourScale, MARGIN, VIEWBOX_WIDTH, VIEWBOX_HEIGHT } from '../../charts/d3/heatmapScales';
import { DAY_LABELS } from '../../charts/d3/colorMap';
import { cellToRenderData, type CellRenderData } from '../../charts/transforms/toHeatmapCells';
import { HeatmapCell } from './HeatmapCell';
import { HeatmapTooltip } from './HeatmapTooltip';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

interface HeatmapNightProps {
  matrix: HeatmapMatrix;
}

const FORMAT_HOUR = (h: number) => {
  if (h === 0) return '12AM';
  if (h === 12) return '12PM';
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}${ampm}`;
};

export function HeatmapNight({ matrix }: HeatmapNightProps) {
  const [hovered, setHovered] = useState<CellRenderData | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const reducedMotion = usePrefersReducedMotion();

  const dayScale = createDayScale();
  const hourScale = createHourScale(NIGHT_SELF_HOURS);
  const maxDuration = Math.max(...matrix.cells.map(c => c.totalDurationMs), 1);

  const renderCells: CellRenderData[] = matrix.cells.map((cell) => {
    const x = dayScale(cell.dayOfWeek)!;
    const y = hourScale(cell.hourOfDay)!;
    return cellToRenderData(cell, x, y, dayScale.bandwidth(), hourScale.bandwidth(), maxDuration);
  });

  const busiest = renderCells.reduce((best, c) => c.totalDurationMs > best.totalDurationMs ? c : best, renderCells[0]!);
  const busiestDay = busiest ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][busiest.dayOfWeek] : '';

  return (
    <figure className="flex-1" onMouseMove={(e) => setMousePos({ x: e.clientX, y: e.clientY })}>
      <figcaption className="sr-only">
        Night Self heatmap: 7 days × {NIGHT_SELF_HOURS.length} hours (6PM–5AM).
        {busiest && busiest.totalDurationMs > 0 && ` Highest activity ${busiestDay} ${FORMAT_HOUR(busiest.hourOfDay)} with ${busiest.label} on ${busiest.topDomains[0] ?? 'various sites'}.`}
      </figcaption>
      <h3 className="text-sm font-semibold text-text-primary mb-2">🌙 Your Night Self</h3>
      <svg viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`} className="w-full" role="img" aria-labelledby="night-self-caption">
        <title id="night-self-caption">Night Self heatmap showing browsing activity during nighttime hours</title>
        {NIGHT_SELF_HOURS.filter((_, i) => i % 3 === 0).map((h) => (
          <text
            key={h}
            x={MARGIN.left - 6}
            y={hourScale(h)! + hourScale.bandwidth() / 2}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-text-muted text-[9px]"
          >
            {FORMAT_HOUR(h)}
          </text>
        ))}
        {DAY_LABELS.map((label, i) => (
          <text
            key={i}
            x={dayScale(i)! + dayScale.bandwidth() / 2}
            y={MARGIN.top - 8}
            textAnchor="middle"
            className="fill-text-muted text-[10px]"
          >
            {label}
          </text>
        ))}
        {renderCells.map((cell) => (
          <HeatmapCell
            key={`${cell.dayOfWeek}-${cell.hourOfDay}`}
            data={cell}
            onHover={setHovered}
            reducedMotion={reducedMotion}
          />
        ))}
      </svg>
      {hovered && <HeatmapTooltip data={hovered} position={mousePos} />}
    </figure>
  );
}