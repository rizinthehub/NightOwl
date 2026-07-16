export interface ActiveDwellState {
  tabId: number;
  domain: string;
  fullUrl: string;
  windowId: number;
  startedAt: number;
  isIncognito: boolean;
  visitRowId?: number;
}
