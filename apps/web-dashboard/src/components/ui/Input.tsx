import { cn } from '../../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  mono?: boolean;
}

export function Input({ label, error, mono, className, ...props }: InputProps) {
  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-text-secondary mb-1.5">
          {label}
        </label>
      )}
      <input
        className={cn(
          'w-full h-11 px-3.5 rounded-lg bg-bg-sunken border border-border-default text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-[rgba(94,234,212,0.3)]',
          mono && 'font-mono',
          error && 'border-status-error focus:ring-[rgba(248,113,113,0.3)]',
          className,
        )}
        {...props}
      />
      {error && (
        <p role="alert" className="text-xs text-status-error mt-1">
          {error}
        </p>
      )}
    </div>
  );
}