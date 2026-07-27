import type { BehaviorCategory } from 'nightowl-shared-types';
import { CATEGORY_COLORS } from '../../charts/d3/colorMap';

const CATEGORY_LABELS: Record<BehaviorCategory, string> = {
  PRODUCTIVE: 'Productive',
  EXPLORATORY: 'Exploratory',
  ESCAPIST: 'Escapist',
};

interface DomainCategoryBadgeProps {
  category: BehaviorCategory;
  isOverridden: boolean;
  onClick: () => void;
}

export function DomainCategoryBadge({ category, isOverridden, onClick }: DomainCategoryBadgeProps) {
  const color = CATEGORY_COLORS[category];
  const label = CATEGORY_LABELS[category];

  return (
    <button
      onClick={onClick}
      className="h-[24px] px-2.5 rounded-full flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-100"
      style={{
        backgroundColor: `${color}1F`,
        border: `1px solid ${color}4D`,
      }}
      title={isOverridden ? 'Custom category — you overrode this.' : `Classified as ${label}`}
    >
      {isOverridden && <span className="text-accent text-xs font-semibold">✱</span>}
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <span className="text-xs font-semibold uppercase tracking-wider" style={{ color }}>{label}</span>
    </button>
  );
}