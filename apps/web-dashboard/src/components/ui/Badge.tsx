import { cn } from '../../lib/utils';
import type { BehaviorCategory } from 'nightowl-shared-types';

const CATEGORY_COLORS: Record<BehaviorCategory, string> = {
  PRODUCTIVE: 'bg-category-productive/15 text-category-productive border-category-productive/30',
  EXPLORATORY: 'bg-category-exploratory/15 text-category-exploratory border-category-exploratory/30',
  ESCAPIST: 'bg-category-escapist/15 text-category-escapist border-category-escapist/30',
};

interface BadgeProps {
  category: BehaviorCategory;
  className?: string;
}

export function Badge({ category, className }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border', CATEGORY_COLORS[category], className)}>
      {category.charAt(0) + category.slice(1).toLowerCase()}
    </span>
  );
}