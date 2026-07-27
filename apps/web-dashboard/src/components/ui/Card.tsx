import { cn } from '../../lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}

export function Card({ children, className, padded = true }: CardProps) {
  return (
    <div className={cn('bg-bg-surface rounded-xl border border-border-default', padded ? 'p-4' : '', className)}>
      {children}
    </div>
  );
}