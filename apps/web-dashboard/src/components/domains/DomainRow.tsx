import type { DomainListItem } from '../../hooks/useAllDomains';
import { formatDuration } from '../../lib/utils';
import { DomainCategoryBadge } from './DomainCategoryBadge';

interface DomainRowProps {
  domain: DomainListItem;
  rank: number;
  onBadgeClick: (domain: DomainListItem) => void;
}

export function DomainRow({ domain, rank, onBadgeClick }: DomainRowProps) {
  return (
    <div className="flex items-center gap-4 h-[56px] px-5 hover:bg-bg-sunken transition-colors border-b border-border-default last:border-b-0">
      <span className="w-[48px] text-xs font-mono text-text-muted">{rank}</span>
      <span className="flex-1 text-sm font-mono font-medium text-text-primary truncate">{domain.domain}</span>
      <span className="w-[96px] text-sm font-mono text-text-secondary text-right">{formatDuration(domain.durationMs)}</span>
      <span className="w-[64px] text-xs font-mono text-text-muted text-right">{domain.visitCount}</span>
      <div className="w-[128px] flex justify-end">
        <DomainCategoryBadge category={domain.category} isOverridden={domain.isOverridden} onClick={() => onBadgeClick(domain)} />
      </div>
    </div>
  );
}