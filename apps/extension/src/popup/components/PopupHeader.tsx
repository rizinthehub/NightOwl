import type { ReactNode } from 'react';

export function PopupHeader({ trackingEnabled, children }: { trackingEnabled: boolean; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-border-default">
      <div className="flex items-center gap-2">
        <span className="text-lg">🦉</span>
        <span className="text-sm font-semibold text-text-primary tracking-wide">NightOwl</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className={`w-2 h-2 rounded-full ${
            trackingEnabled ? 'bg-accent-mint' : 'bg-text-muted'
          }`}
        />
        <span className="text-xs text-text-muted">
          {trackingEnabled ? 'Tracking' : 'Paused'}
        </span>
        {children}
      </div>
    </div>
  );
}