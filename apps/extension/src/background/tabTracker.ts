import { extractRegistrableDomain } from 'nightowl-shared-classifier';
import { isTrackingEnabled } from '../shared-ext/isTrackingEnabled';
import { shouldSkipForIncognito } from './incognitoGuard';
import { getActiveDwell, setActiveDwell } from './sessionState';
import { writeVisit, updateVisitDuration } from './visitWriter';
import { MIN_DWELL_MS } from 'nightowl-shared-tokens';

export async function onTabUpdated(
  tabId: number,
  changeInfo: chrome.tabs.TabChangeInfo,
  tab: chrome.tabs.Tab,
): Promise<void> {
  if (changeInfo.status !== 'complete') return;
  if (shouldSkipForIncognito(tab)) return;
  if (!(await isTrackingEnabled())) return;

  const url = changeInfo.url ?? tab.url;
  if (!url) return;

  const domain = extractRegistrableDomain(url);
  if (!domain) return;

  await closeDwellIfAny(tabId);

  const now = Date.now();
  const result = await writeVisit(domain, now);
  if (!result.written || !result.visitId) return;

  await setActiveDwell({
    tabId,
    domain,
    fullUrl: url,
    windowId: tab.windowId,
    startedAt: now,
    isIncognito: false,
    visitRowId: result.visitId,
  });
}

export async function onTabActivated(info: chrome.tabs.TabActiveInfo): Promise<void> {
  const dwell = await getActiveDwell();
  if (dwell && dwell.tabId !== info.tabId) {
    await closeDwellIfAny(dwell.tabId);
  }
}

export async function onTabRemoved(tabId: number): Promise<void> {
  const dwell = await getActiveDwell();
  if (dwell && dwell.tabId === tabId) {
    await closeDwellIfAny(tabId);
  }
}

async function closeDwellIfAny(tabId: number): Promise<void> {
  const dwell = await getActiveDwell();
  if (!dwell || dwell.tabId !== tabId) return;
  const durationMs = Date.now() - dwell.startedAt;
  if (durationMs >= MIN_DWELL_MS && dwell.visitRowId != null) {
    await updateVisitDuration(dwell.visitRowId, durationMs);
  }
  await setActiveDwell(null);
}