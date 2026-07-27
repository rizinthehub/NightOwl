import { HOSTING_MODE } from './hostingMode';

/**
 * Typed wrapper around chrome.runtime.sendMessage for the dashboard.
 * Only works in extension mode (same-origin extension pages).
 * In Vercel mode, throws — Vercel operations use direct DB access instead.
 */
export async function sendMessage<T = unknown>(
  msg: { type: string; payload?: unknown },
): Promise<T> {
  if (HOSTING_MODE !== 'extension') {
    throw new Error('sendMessage only works in extension mode');
  }

  const response = await chrome.runtime.sendMessage(msg);

  if (!response) {
    throw new Error('No response from service worker');
  }

  if (response.ok === false) {
    throw new Error(response.error?.message ?? 'Unknown error');
  }

  return response.data as T;
}