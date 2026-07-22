import { scaleBand } from 'd3-scale';
import { scaleLinear } from 'd3-scale';

export const CELL_WIDTH = 54;
export const CELL_HEIGHT = 20;
export const CELL_GAP = 2;
export const MARGIN = { top: 24, right: 12, bottom: 8, left: 36 };
export const VIEWBOX_WIDTH = 480;
export const VIEWBOX_HEIGHT = 320;

export function createDayScale() {
  return scaleBand<number>()
    .domain([0, 1, 2, 3, 4, 5, 6])
    .range([MARGIN.left, VIEWBOX_WIDTH - MARGIN.right])
    .padding(CELL_GAP / (CELL_WIDTH + CELL_GAP));
}

export function createHourScale(hours: readonly number[]) {
  return scaleBand<number>()
    .domain([...hours])
    .range([MARGIN.top, VIEWBOX_HEIGHT - MARGIN.bottom])
    .padding(CELL_GAP / (CELL_HEIGHT + CELL_GAP));
}

export function createOpacityScale(maxDuration: number) {
  return scaleLinear<number, number>()
    .domain([0, Math.max(maxDuration, 1)])
    .range([0.15, 1])
    .clamp(true);
}