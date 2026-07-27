import { useState, useEffect } from 'react';
import { db } from 'nightowl-shared-db';
import type { BehaviorCategory, DomainOverride } from 'nightowl-shared-types';
import { classifyDomain } from 'nightowl-shared-classifier';

export interface DomainListItem {
  domain: string;
  durationMs: number;
  visitCount: number;
  category: BehaviorCategory;
  isOverridden: boolean;
  defaultCategory: BehaviorCategory;
  override: DomainOverride | undefined;
}

export function useAllDomains(refreshKey = 0): DomainListItem[] | undefined {
  const [domains, setDomains] = useState<DomainListItem[] | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const visits = await db.visits.toArray();
      const overrides = await db.domainOverrides.toArray();

      if (cancelled) return;

      const overrideMap = new Map<string, DomainOverride>();
      for (const o of overrides) {
        overrideMap.set(o.domain, o);
      }

      // Build a simple overrides record for classifyDomain
      const overrideRecord: Record<string, BehaviorCategory> = {};
      for (const o of overrides) {
        overrideRecord[o.domain] = o.customCategory;
      }

      const domainMap = new Map<string, DomainListItem>();

      for (const v of visits) {
        const override = overrideMap.get(v.domain);
        const effectiveCategory = override ? override.customCategory : v.category;

        const existing = domainMap.get(v.domain);
        if (existing) {
          existing.durationMs += v.duration;
          existing.visitCount += 1;
        } else {
          // classifyDomain with empty overrides gives us the pure default classification
          const defaultResult = classifyDomain(v.domain, {});
          domainMap.set(v.domain, {
            domain: v.domain,
            durationMs: v.duration,
            visitCount: 1,
            category: effectiveCategory,
            isOverridden: !!override,
            defaultCategory: defaultResult.category,
            override,
          });
        }
      }

      setDomains(Array.from(domainMap.values()));
    }

    load();

    return () => { cancelled = true; };
  }, [refreshKey]);

  return domains;
}