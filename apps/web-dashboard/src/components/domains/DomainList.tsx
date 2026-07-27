import type { DomainListItem } from '../../hooks/useAllDomains';
import { DomainRow } from './DomainRow';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

interface DomainListProps {
  domains: DomainListItem[];
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onBadgeClick: (domain: DomainListItem) => void;
}

export function DomainList({ domains, page, totalPages, onPageChange, onBadgeClick }: DomainListProps) {
  return (
    <Card padded={false}>
      <div>
        {domains.map((d, i) => (
          <DomainRow
            key={d.domain}
            domain={d}
            rank={(page - 1) * 20 + i + 1}
            onBadgeClick={onBadgeClick}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 py-4 border-t border-border-default">
          <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            Prev
          </Button>
          <span className="text-xs font-mono text-text-muted">
            Page {page} of {totalPages}
          </span>
          <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </Card>
  );
}