import { Spinner } from '../ui/Spinner';

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Loading…' }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <Spinner size={32} />
      <p className="mt-3 text-sm text-text-secondary">{label}</p>
    </div>
  );
}