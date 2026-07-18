import { getQuotaStatus } from 'nightowl-shared-db';

export async function handleGetStorageQuota() {
  const status = await getQuotaStatus();
  return status;
}