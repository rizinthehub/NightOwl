export async function sendMessage<T = unknown>(
  msg: { type: string; payload?: unknown },
): Promise<T> {
  const res: any = await chrome.runtime.sendMessage(msg);
  if (!res.ok) {
    throw new Error(`[${res.error.code}] ${res.error.message}`);
  }
  return res.data as T;
}