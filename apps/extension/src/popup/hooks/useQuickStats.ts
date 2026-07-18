import { useEffect, useState } from 'react';
import { sendMessage } from '../lib/sendMessage';

export interface QuickStatsData {
  currentTimeWindow: string;
  categorySplit: { PRODUCTIVE: number; EXPLORATORY: number; ESCAPIST: number };
  topDomainsToday: { domain: string; durationMs: number; visitCount: number; category: string }[];
  todayTotalVisits: number;
  todayTotalDurationMs: number;
}

export function useQuickStats(scope: 'today' | 'thisWeek' | 'lastWeek' = 'today') {
  const [data, setData] = useState<QuickStatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    sendMessage<QuickStatsData>({
      type: 'MSG_GET_QUICK_STATS',
      payload: { asOfTimestamp: Date.now(), windowSize: scope },
    })
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));

    // Refresh on settings changes
    const onBroadcast = (msg: any) => {
      if (msg?.type === 'MSG_SETTINGS_CHANGED') {
        sendMessage<QuickStatsData>({
          type: 'MSG_GET_QUICK_STATS',
          payload: { asOfTimestamp: Date.now(), windowSize: scope },
        })
          .then((d) => setData(d))
          .catch(() => {});
      }
    };
    chrome.runtime.onMessage.addListener(onBroadcast);
    return () => chrome.runtime.onMessage.removeListener(onBroadcast);
  }, [scope]);

  return { data, loading };
}