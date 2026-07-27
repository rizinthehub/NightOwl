import { useState } from 'react';
import type { BehaviorCategory } from 'nightowl-shared-types';
import { copy } from '../lib/copy';
import { useAllDomains, type DomainListItem } from '../hooks/useAllDomains';
import { LoadingState } from '../components/feedback/LoadingState';
import { EmptyState } from '../components/feedback/EmptyState';
import { DomainListControls } from '../components/domains/DomainListControls';
import { DomainList } from '../components/domains/DomainList';
import { CategoryOverrideModal } from '../components/domains/CategoryOverrideModal';
import { useToast } from '../components/ui/ToastProvider';

const PAGE_SIZE = 20;

export function DomainsRoute() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'time' | 'visits' | 'name'>('time');
  const [activeCategories, setActiveCategories] = useState<Set<BehaviorCategory>>(new Set());
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [overrideDomain, setOverrideDomain] = useState<DomainListItem | null>(null);

  const toast = useToast();
  const allDomains = useAllDomains(refreshKey);

  // Filter
  const filtered = allDomains
    ?.filter((d) => d.domain.toLowerCase().includes(search.toLowerCase()))
    ?.filter((d) => activeCategories.size === 0 || activeCategories.has(d.category));

  // Sort
  const sorted = [...(filtered ?? [])].sort((a, b) => {
    if (sort === 'time') return b.durationMs - a.durationMs;
    if (sort === 'visits') return b.visitCount - a.visitCount;
    return a.domain.localeCompare(b.domain);
  });

  // Paginate
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleCategoryToggle(cat: BehaviorCategory) {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
    setPage(1);
  }

  function handleOverrideSaved(domain: string, category: BehaviorCategory | null) {
    setRefreshKey((prev) => prev + 1);
    setOverrideDomain(null);
    if (category) {
      const catLabel = category.charAt(0) + category.slice(1).toLowerCase();
      toast.push({ kind: 'success', message: `${domain} is now ${catLabel}` });
    } else {
      toast.push({ kind: 'success', message: `${domain} is back to the default category` });
    }
  }

  if (allDomains === undefined) return <LoadingState label="Loading domains…" />;
  if (allDomains.length === 0) {
    return (
      <EmptyState
        title={copy.dashboard.domains.title}
        body="NightOwl hasn't tracked any domains yet. Browse some sites to fill the list."
      />
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-text-primary">{copy.dashboard.domains.title}</h1>
      <p className="text-sm text-text-secondary mt-1 mb-4">{copy.dashboard.domains.subheading}</p>

      <DomainListControls
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        sort={sort}
        onSortChange={(s) => { setSort(s); setPage(1); }}
        activeCategories={activeCategories}
        onCategoryToggle={handleCategoryToggle}
      />

      {sorted.length > 0 ? (
        <DomainList
          domains={paged}
          page={safePage}
          totalPages={totalPages}
          onPageChange={(p) => setPage(p)}
          onBadgeClick={(d) => setOverrideDomain(d)}
        />
      ) : (
        <EmptyState title={copy.dashboard.domains.noResults} body="" />
      )}

      {overrideDomain && (
        <CategoryOverrideModal
          domainItem={overrideDomain}
          open={!!overrideDomain}
          onClose={() => setOverrideDomain(null)}
          onSaved={handleOverrideSaved}
        />
      )}
    </div>
  );
}