interface TrackingToggleProps {
  enabled: boolean;
  onToggle: (next: boolean) => void;
}

export function TrackingToggle({ enabled, onToggle }: TrackingToggleProps) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-border-default">
      <span className="text-sm text-text-secondary">
        {enabled ? 'Tracking is on' : 'Tracking is paused'}
      </span>
      <button
        role="switch"
        aria-checked={enabled}
        onClick={() => onToggle(!enabled)}
        className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        style={{
          backgroundColor: enabled ? '#4ade80' : '#374151',
          boxShadow: enabled ? 'none' : 'inset 0 0 0 1px #4b5563',
        }}
      >
        <span
          className="inline-block h-4 w-4 rounded-full transition-transform duration-200"
          style={{
            transform: enabled ? 'translateX(24px)' : 'translateX(4px)',
            backgroundColor: '#ffffff',
            boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
          }}
        />
      </button>
    </div>
  );
}