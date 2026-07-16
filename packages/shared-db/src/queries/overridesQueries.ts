import { db } from '../database';
import type { DomainOverride, BehaviorCategory } from 'nightowl-shared-types';

export async function getOverride(domain: string): Promise<DomainOverride | undefined> {
  return db.domainOverrides.get(domain);
}

export async function setOverride(domain: string, customCategory: BehaviorCategory): Promise<void> {
  await db.domainOverrides.put({ domain, customCategory, updatedAt: Date.now() });
}

export async function deleteOverride(domain: string): Promise<void> {
  await db.domainOverrides.delete(domain);
}

export async function listOverrides(): Promise<DomainOverride[]> {
  return db.domainOverrides.toArray();
}

export async function getOverridesMap(): Promise<Record<string, BehaviorCategory>> {
  const overrides = await db.domainOverrides.toArray();
  return Object.fromEntries(overrides.map((o) => [o.domain, o.customCategory]));
}
