import { useParams } from 'react-router-dom';
import { copy } from '../lib/copy';
import { useWeekReport } from '../hooks/useWeekReport';
import { LoadingState } from '../components/feedback/LoadingState';
import { EmptyState } from '../components/feedback/EmptyState';
import { ErrorState } from '../components/feedback/ErrorState';
import { ShadowScheduleHeader } from '../components/shadow/ShadowScheduleHeader';
import { ShadowSchedule } from '../components/shadow/ShadowSchedule';
import { HonestLinkedInSection } from '../components/honest/HonestLinkedInSection';
import { WeeklyReportCards } from '../components/report/WeeklyReportCards';
import { formatWeekRange } from '../lib/dateUtils';

export function WeekReportRoute() {
  const { weekId } = useParams<{ weekId: string }>();

  if (!weekId) {
    return <ErrorState title="Invalid week" message="No week ID provided in the URL." />;
  }

  const dateCheck = new Date(weekId + 'T00:00:00');
  if (isNaN(dateCheck.getTime()) || dateCheck.getDay() !== 1) {
    return (
      <ErrorState
        title="Invalid week ID"
        message={`"${weekId}" is not a valid Monday date in YYYY-MM-DD format.`}
      />
    );
  }

  const report = useWeekReport(weekId);

  if (report === undefined) return <LoadingState label={`Loading ${formatWeekRange(weekId)}…`} />;
  if (report === null) return (
    <EmptyState
      title={`No data for ${formatWeekRange(weekId)}`}
      body="NightOwl wasn't tracking during this week. Browse some sites to fill your schedule."
    />
  );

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