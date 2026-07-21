interface EmptyStateProps {
  icon?: string;
  title: string;
  body?: string;
}

export function EmptyState({ icon = '🌙', title, body }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <span className="text-4xl mb-4">{icon}</span>
      <h2 className="text-lg font-semibold text-text-primary mb-1">{title}</h2>
      {body && <p className="text-sm text-text-secondary max-w-sm">{body}</p>}
    </div>
  );
}