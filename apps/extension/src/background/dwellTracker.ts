import { getActiveDwell } from './sessionState';
import { updateVisitDuration } from './visitWriter';
import { MIN_DWELL_MS } from 'nightowl-shared-tokens';

export async function tickActiveDwell(): Promise<void> {
  const dwell = await getActiveDwell();
  if (!dwell?.visitRowId) return;
  const durationMs = Date.now() - dwell.startedAt;
  if (durationMs < MIN_DWELL_MS) return;
  await updateVisitDuration(dwell.visitRowId, durationMs);
}
