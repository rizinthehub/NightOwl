import { Search } from 'lucide-react';
import type { BehaviorCategory } from 'nightowl-shared-types';
import { CATEGORY_COLORS } from '../../charts/d3/colorMap';
import { copy } from '../../lib/copy';

interface DomainListControlsProps {
  search: string;
  onSearchChange: (value: string) => void;
  sort: 'time' | 'visits' | 'name';
  onSortChange: (value: 'time' | 'visits' | 'name') => void;
  activeCategories: Set<BehaviorCategory>;
  onCategoryToggle: (category: BehaviorCategory) => void;
}

const CATEGORIES: BehaviorCategory[] = ['PRODUCTIVE', 'EXPLORATORY', 'ESCAPIST'];

const CATEGORY_LABELS: Record<BehaviorCategory, string> = {
  PRODUCTIVE: copy.dashboard.domains.categoryProductive,
  EXPLORATORY: copy.dashboard.domains.categoryExploratory,
  ESCAPIST: copy.dashboard.domains.categoryEscapist,
};

export function DomainListControls({
  search,
  onSearchChange,
  sort,
  onSortChange,
  activeCategories,
  onCategoryToggle,
}: DomainListControlsProps) {
  return (
    <div className="flex items-center gap-4 mb-4">
      {/* Search input */}
      <div className="relative max-w-[320px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={copy.dashboard.domains.search}
          className="w-full h-10 pl-9 pr-3 rounded-lg bg-bg-sunken border border-border-default text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-[rgba(94,234,212,0.3)]"
        />
      </div>

      {/* Sort dropdown */}
      <select
        value={sort}
        onChange={(e) => onSortChange(e.target.value as 'time' | 'visits' | 'name')}
        className="h-10 px-3 rounded-lg bg-bg-sunken border border-border-default text-sm text-text-primary cursor-pointer focus:border-accent focus:outline-none focus:ring-2 focus:ring-[rgba(94,234,212,0.3)] appearance-none"
      >
        <option value="time">{copy.dashboard.domains.sortByTime}</option>
        <option value="visits">{copy.dashboard.domains.sortByVisits}</option>
        <option value="name">{copy.dashboard.domains.sortByName}</option>
      </select>

      {/* Category filter chips */}
      <div className="flex items-center gap-2">
        {CATEGORIES.map((cat) => {
          const color = CATEGORY_COLORS[cat];
          const isActive = activeCategories.has(cat);
          return (
            <button
              key={cat}
              onClick={() => onCategoryToggle(cat)}
              className="h-[28px] px-3 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors"
              style={{
                backgroundColor: isActive ? `${color}20` : 'transparent',
                border: `1px solid ${isActive ? color : `${color}4D`}`,
                color: color,
              }}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          );
        })}
      </div>
    </div>
  );
}