import { OpenDashboardButton } from './OpenDashboardButton';

export function PopupFooter() {
  return (
    <div className="flex items-center justify-between px-4 py-2 border-t border-border-default">
      <span className="text-[10px] text-text-muted">NightOwl v1.0.0</span>
      <OpenDashboardButton />
    </div>
  );
}