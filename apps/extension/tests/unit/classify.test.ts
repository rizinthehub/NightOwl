import { describe, it, expect } from 'vitest';
import { classifyDomain, extractRegistrableDomain, DEFAULT_DOMAIN_MAP } from 'nightowl-shared-classifier';

describe('classifyDomain', () => {
  it('classifies every domain in the default map correctly', () => {
    const overrides: Record<string, string> = {};
    for (const [domain, expectedCategory] of Object.entries(DEFAULT_DOMAIN_MAP)) {
      const { category, isOverridden } = classifyDomain(domain, overrides);
      expect(category).toBe(expectedCategory);
      expect(isOverridden).toBe(false);
    }
  });

  it('returns override when present', () => {
    const overrides = { 'youtube.com': 'EXPLORATORY' };
    const { category, isOverridden } = classifyDomain('youtube.com', overrides);
    expect(category).toBe('EXPLORATORY');
    expect(isOverridden).toBe(true);
  });

  it('returns EXPLORATORY for unlisted domains', () => {
    const overrides: Record<string, string> = {};
    const { category, isOverridden } = classifyDomain('random-blog.xyz', overrides);
    expect(category).toBe('EXPLORATORY');
    expect(isOverridden).toBe(false);
  });

  it('default map has at least 30 domains', () => {
    expect(Object.keys(DEFAULT_DOMAIN_MAP).length).toBeGreaterThanOrEqual(30);
  });
});