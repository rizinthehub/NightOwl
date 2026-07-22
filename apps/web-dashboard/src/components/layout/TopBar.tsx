import { NavLink, useLocation } from 'react-router-dom';
import { copy } from '../../lib/copy';
import { WeekPicker } from '../filters/WeekPicker';

export function TopBar() {
  const location = useLocation();

  return (
    <header className="border-b border-border-default bg-bg-surface/50 backdrop-blur-sm sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🦉</span>
          <span className="text-base font-semibold tracking-wide">NightOwl</span>
        </div>
        <nav className="flex items-center gap-1">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-md text-sm transition-colors ${
                isActive ? 'bg-accent/15 text-accent' : 'text-text-secondary hover:text-text-primary hover:bg-bg-surface'
              }`
            }
          >
            {copy.dashboard.nav.shadowSchedule}
          </NavLink>
          <NavLink
            to="/domains"
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-md text-sm transition-colors ${
                isActive ? 'bg-accent/15 text-accent' : 'text-text-secondary hover:text-text-primary hover:bg-bg-surface'
              }`
            }
          >
            {copy.dashboard.nav.domains}
          </NavLink>
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-md text-sm transition-colors ${
                isActive ? 'bg-accent/15 text-accent' : 'text-text-secondary hover:text-text-primary hover:bg-bg-surface'
              }`
            }
          >
            {copy.dashboard.nav.settings}
          </NavLink>
        </nav>
        {(location.pathname === '/' || location.pathname.startsWith('/week/')) && <WeekPicker />}
      </div>
    </header>
  );
}