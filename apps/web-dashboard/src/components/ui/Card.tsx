import { cn } from '../../lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={cn('bg-bg-surface rounded-xl border border-border-default p-4', className)}>
      {children}
    </div>
  );
}