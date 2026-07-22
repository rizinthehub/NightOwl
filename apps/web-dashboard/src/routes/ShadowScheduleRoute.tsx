import { copy } from '../lib/copy';
import { useCurrentWeekReport } from '../hooks/useCurrentWeekReport';
import { LoadingState } from '../components/feedback/LoadingState';
import { EmptyState } from '../components/feedback/EmptyState';
import { ShadowScheduleHeader } from '../components/shadow/ShadowScheduleHeader';
import { ShadowSchedule } from '../components/shadow/ShadowSchedule';
import { HonestLinkedInSection } from '../components/honest/HonestLinkedInSection';
import { WeeklyReportCards } from '../components/report/WeeklyReportCards';

export function ShadowScheduleRoute() {
  const report = useCurrentWeekReport();

  if (report === undefined) return <LoadingState label={copy.dashboard.shadow.loading} />;
  if (report === null) return <EmptyState title={copy.dashboard.shadow.empty.title} body={copy.dashboard.shadow.empty.body} />;

  return (
    <div>
      <ShadowScheduleHeader
        weekStart={report.weekStartDate}
        weekEnd={report.weekEndDate}
        totalVisits={report.totalVisits}
        totalDurationMs={report.totalDurationMs}
      />
      <ShadowSchedule data={report.shadowSchedule} />
      <HonestLinkedInSection data={report.honestVsLinkedIn} />
      <WeeklyReportCards report={report} />
    </div>
  );
}