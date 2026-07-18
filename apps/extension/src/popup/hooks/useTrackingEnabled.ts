import { useCallback, useEffect, useState } from 'react';
import { sendMessage } from '../lib/sendMessage';

export function useTrackingEnabled() {
  const [enabled, setEnabled] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    sendMessage<{ enabled: boolean }>({
      type: 'MSG_GET_TRACKING_ENABLED',
      payload: {},
    })
      .then((d) => setEnabled(d.enabled))
      .finally(() => setLoading(false));

    // Listen for settings changes broadcast from background
    const onBroadcast = (msg: any) => {
      if (
        msg?.type === 'MSG_SETTINGS_CHANGED' &&
        msg.payload?.keys?.includes('trackingEnabled')
      ) {
        sendMessage<{ enabled: boolean }>({
          type: 'MSG_GET_TRACKING_ENABLED',
          payload: {},
        }).then((d) => setEnabled(d.enabled));
      }
    };
    chrome.runtime.onMessage.addListener(onBroadcast);
    return () => chrome.runtime.onMessage.removeListener(onBroadcast);
  }, []);

  const toggle = useCallback(async (next: boolean) => {
    setEnabled(next); // optimistic update
    try {
      await sendMessage({ type: 'MSG_SET_TRACKING_ENABLED', payload: { enabled: next } });
    } catch {
      setEnabled(!next); // revert on error
    }
  }, []);

  return { enabled, loading, toggle };
}