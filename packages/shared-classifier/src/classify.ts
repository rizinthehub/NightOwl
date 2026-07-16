import type { BehaviorCategory } from 'nightowl-shared-types';
import { DEFAULT_DOMAIN_MAP } from './defaultDomains';

export function classifyDomain(
  domain: string,
  overrides: Record<string, BehaviorCategory>,
): { category: BehaviorCategory; isOverridden: boolean } {
  if (overrides[domain]) {
    return { category: overrides[domain], isOverridden: true };
  }
  if (DEFAULT_DOMAIN_MAP[domain]) {
    return { category: DEFAULT_DOMAIN_MAP[domain], isOverridden: false };
  }
  return { category: 'EXPLORATORY', isOverridden: false };
}
