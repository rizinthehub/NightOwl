export function shouldSkipForIncognito(tab: chrome.tabs.Tab): boolean {
  return tab.incognito === true;
}
