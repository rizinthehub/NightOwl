import type { ShadowScheduleData } from 'nightowl-shared-types';
import { HeatmapDay } from './HeatmapDay';
import { HeatmapNight } from './HeatmapNight';
import { HeatmapLegend } from './HeatmapLegend';

interface ShadowScheduleProps {
  data: ShadowScheduleData;
}

export function ShadowSchedule({ data }: ShadowScheduleProps) {
  return (
    <div>
      <div className="flex gap-4 mb-2">
        <div className="flex-1 bg-bg-surface rounded-xl border border-border-default p-4">
          <HeatmapDay matrix={data.daySelf} />
        </div>
        <div className="flex-1 bg-bg-surface rounded-xl border border-border-default p-4">
          <HeatmapNight matrix={data.nightSelf} />
        </div>
      </div>
      <HeatmapLegend />
    </div>
  );
}