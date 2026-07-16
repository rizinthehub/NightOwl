import { QUOTA_WARN_THRESHOLD } from 'nightowl-shared-tokens';

export interface QuotaStatus {
  usageBytes: number;
  quotaBytes: number;
  fraction: number;
  warning: boolean;
}

export async function getQuotaStatus(): Promise<QuotaStatus> {
  if (!navigator.storage?.estimate) {
    return { usageBytes: 0, quotaBytes: 0, fraction: 0, warning: false };
  }
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  const fraction = quota > 0 ? usage / quota : 0;
  return {
    usageBytes: usage,
    quotaBytes: quota,
    fraction,
    warning: fraction >= QUOTA_WARN_THRESHOLD,
  };
}
