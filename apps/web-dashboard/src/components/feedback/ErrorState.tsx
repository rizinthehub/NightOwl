interface ErrorStateProps {
  message?: string;
}

export function ErrorState({ message = 'Something went wrong.' }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <span className="text-4xl mb-4">⚠️</span>
      <h2 className="text-lg font-semibold text-status-error mb-1">Error</h2>
      <p className="text-sm text-text-secondary max-w-sm">{message}</p>
    </div>
  );
}