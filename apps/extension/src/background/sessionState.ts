import type { ActiveDwellState } from '../shared-ext/types';
import { STORAGE_KEYS } from '../shared-ext/constants';

const KEY = STORAGE_KEYS.SESSION_ACTIVE_DWELL;

export async function getActiveDwell(): Promise<ActiveDwellState | null> {
  const res = await chrome.storage.session.get(KEY);
  return (res[KEY] as ActiveDwellState) ?? null;
}

export async function setActiveDwell(state: ActiveDwellState | null): Promise<void> {
  if (state === null) {
    await chrome.storage.session.remove(KEY);
  } else {
    await chrome.storage.session.set({ [KEY]: state });
  }
}
