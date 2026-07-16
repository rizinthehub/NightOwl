import { db } from '../database';
import { classifyDomain } from 'nightowl-shared-classifier';
import type { Visit, BehaviorCategory } from 'nightowl-shared-types';

export async function getVisitsInRangeReclassified(
  startMs: number,
  endMs: number,
): Promise<Visit[]> {
  const [visits, overrides] = await Promise.all([
    db.visits.where('timestamp').between(startMs, endMs).toArray(),
    db.domainOverrides.toArray(),
  ]);
  const overridesMap = Object.fromEntries(
    overrides.map((o) => [o.domain, o.customCategory]),
  ) as Record<string, BehaviorCategory>;
  return visits.map((v) => {
    const { category, isOverridden } = classifyDomain(v.domain, overridesMap);
    return { ...v, category, isOverridden };
  });
}

export async function getVisitCount(): Promise<number> {
  return db.visits.count();
}

export async function getVisitsForToday(): Promise<Visit[]> {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return getVisitsInRangeReclassified(startOfToday, Date.now());
}
