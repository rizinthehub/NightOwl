import { db } from 'nightowl-shared-db';
import { MessageType } from 'nightowl-shared-types';
import type { BehaviorCategory } from 'nightowl-shared-types';

export async function handleSetDomainOverride(payload: {
  domain: string;
  category: BehaviorCategory | null;
}): Promise<{ domain: string; applied: BehaviorCategory | null }> {
  if (payload.category === null) {
    await db.domainOverrides.delete(payload.domain);
  } else {
    await db.domainOverrides.put({
      domain: payload.domain,
      customCategory: payload.category,
      updatedAt: Date.now(),
    });
  }

  await db.weeklyReports.clear();

  chrome.runtime.sendMessage({
    type: MessageType.MSG_SETTINGS_CHANGED,
    payload: { keys: ['domainOverrides'] },
  }).catch(() => {});

  return { domain: payload.domain, applied: payload.category };
}