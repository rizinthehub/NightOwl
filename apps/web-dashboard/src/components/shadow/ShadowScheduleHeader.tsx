import { formatDuration } from '../../lib/utils';

interface ShadowScheduleHeaderProps {
  weekStart: string;
  weekEnd: string;
  totalVisits: number;
  totalDurationMs: number;
}

export function ShadowScheduleHeader({ weekStart, weekEnd, totalVisits, totalDurationMs }: ShadowScheduleHeaderProps) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-text-primary mb-1">Your Shadow Schedule</h1>
      <p className="text-sm text-text-secondary">
        {weekStart} — {weekEnd} · {totalVisits} visits · {formatDuration(totalDurationMs)} tracked
      </p>
    </div>
  );
}