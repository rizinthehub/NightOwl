export function WeekSelector({
  value,
  onChange,
}: {
  value: 'today' | 'thisWeek' | 'lastWeek';
  onChange: (v: 'today' | 'thisWeek' | 'lastWeek') => void;
}) {
  const options: { key: 'today' | 'thisWeek' | 'lastWeek'; label: string }[] = [
    { key: 'today', label: 'Today' },
    { key: 'thisWeek', label: 'This Week' },
    { key: 'lastWeek', label: 'Last Week' },
  ];

  return (
    <div className="flex px-4 pt-3 gap-1">
      {options.map((opt) => (
        <button
          key={opt.key}
          onClick={() => onChange(opt.key)}
          className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
            value === opt.key
              ? 'bg-accent-mint/20 text-accent-mint'
              : 'text-text-muted hover:text-text-secondary'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}