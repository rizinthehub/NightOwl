export async function handleOpenDashboard(payload: {
  route?: string;
}): Promise<{ opened: boolean; tabId: number }> {
  const url =
    chrome.runtime.getURL('src/extension-dashboard/index.html') +
    '#' +
    (payload.route ?? '/');

  const tab = await chrome.tabs.create({ url });
  return { opened: true, tabId: tab.id ?? -1 };
}