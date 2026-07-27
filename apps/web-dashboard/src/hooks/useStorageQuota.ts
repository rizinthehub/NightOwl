import { useState, useEffect } from 'react';
import { HOSTING_MODE } from '../lib/hostingMode';
import { MessageType } from 'nightowl-shared-types';
import { sendMessage } from '../lib/sendMessage';

export interface QuotaStatus {
  usageBytes: number;
  quotaBytes: number;
  fraction: number;
  warning: boolean;
}

const FALLBACK: QuotaStatus = { usageBytes: 0, quotaBytes: 0, fraction: 0, warning: false };

export function useStorageQuota(): QuotaStatus {
  const [status, setStatus] = useState<QuotaStatus>(FALLBACK);

  useEffect(() => {
    if (HOSTING_MODE !== 'extension') {
      // In Vercel mode, use navigator.storage.estimate directly
      if (navigator.storage?.estimate) {
        navigator.storage.estimate().then(({ usage = 0, quota = 0 }) => {
          const fraction = quota > 0 ? usage / quota : 0;
          setStatus({ usageBytes: usage, quotaBytes: quota, fraction, warning: fraction >= 0.8 });
        });
      }
      return;
    }

    // In extension mode, ask the service worker
    sendMessage<QuotaStatus>({
      type: MessageType.MSG_GET_STORAGE_QUOTA,
      payload: {},
    })
      .then((data) => setStatus(data ?? FALLBACK))
      .catch(() => setStatus(FALLBACK));
  }, []);

  return status;
}