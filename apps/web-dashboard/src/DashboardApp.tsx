import { HashRouter, BrowserRouter, Routes, Route } from 'react-router-dom';
import { HOSTING_MODE } from './lib/hostingMode';
import { AppShell } from './components/layout/AppShell';
import { ToastProvider } from './components/ui/ToastProvider';
import { ShadowScheduleRoute } from './routes/ShadowScheduleRoute';
import { WeekReportRoute } from './routes/WeekReportRoute';
import { DomainsRoute } from './routes/DomainsRoute';
import { SettingsRoute } from './routes/SettingsRoute';
import { ImportRoute } from './routes/ImportRoute';
import { NotFoundRoute } from './routes/NotFoundRoute';

const Router = HOSTING_MODE === 'extension' ? HashRouter : BrowserRouter;

export function DashboardApp() {
  return (
    <ToastProvider>
      <Router>
        <AppShell>
          <Routes>
            <Route path="/" element={<ShadowScheduleRoute />} />
            <Route path="/week/:weekId" element={<WeekReportRoute />} />
            <Route path="/domains" element={<DomainsRoute />} />
            <Route path="/settings" element={<SettingsRoute />} />
            {HOSTING_MODE === 'vercel' && <Route path="/import" element={<ImportRoute />} />}
            <Route path="*" element={<NotFoundRoute />} />
          </Routes>
        </AppShell>
      </Router>
    </ToastProvider>
  );
}