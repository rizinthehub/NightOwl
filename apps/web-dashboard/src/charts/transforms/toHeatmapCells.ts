import type { HeatmapCell, BehaviorCategory } from 'nightowl-shared-types';
import { CATEGORY_COLORS, HEAT_SCALE } from '../d3/colorMap';

export interface CellRenderData {
  dayOfWeek: number;
  hourOfDay: number;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  opacity: number;
  label: string;
  totalDurationMs: number;
  visitCount: number;
  dominantCategory: BehaviorCategory | null;
  topDomains: string[];
}

export function cellToRenderData(
  cell: HeatmapCell,
  x: number,
  y: number,
  width: number,
  height: number,
  maxDuration: number,
): CellRenderData {
  const opacity = cell.totalDurationMs > 0
    ? Math.min(cell.totalDurationMs / Math.max(maxDuration, 1), 1) * 0.85 + 0.15
    : 0.08;

    let fill: string;
  if (cell.dominantCategory) {
    fill = CATEGORY_COLORS[cell.dominantCategory]!;
  } else if (cell.totalDurationMs > 0) {
    const heatIndex = Math.min(
      Math.floor((cell.totalDurationMs / Math.max(maxDuration, 1)) * (HEAT_SCALE.length - 1)),
      HEAT_SCALE.length - 1,
    );
    fill = HEAT_SCALE[Math.max(heatIndex, 1)]!;
  } else {
    fill = HEAT_SCALE[0]!;
  }
  const topDomains = cell.topDomainsInCell.map(d => d.domain);
  const hours = Math.floor(cell.totalDurationMs / 3600000);
  const mins = Math.floor((cell.totalDurationMs % 3600000) / 60000);
  const label = cell.totalDurationMs > 0
    ? `${hours > 0 ? hours + 'h ' : ''}${mins}m`
    : '';

  return {
    dayOfWeek: cell.dayOfWeek,
    hourOfDay: cell.hourOfDay,
    x, y, width, height,
    fill, opacity,
    label,
    totalDurationMs: cell.totalDurationMs,
    visitCount: cell.visitCount,
    dominantCategory: cell.dominantCategory,
    topDomains,
  };
}