import { db } from '../database';
import { RETENTION_DAYS } from 'nightowl-shared-tokens';

export async function purgeOldVisits(now = Date.now()): Promise<number> {
  const cutoff = now - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const deletedCount = await db.visits
    .where('timestamp')
    .below(cutoff)
    .delete();
  return deletedCount;
}
