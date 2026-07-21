import { sendMessage } from '../lib/sendMessage';
import { MessageType } from 'nightowl-shared-types';

export function OpenDashboardButton() {
  const handleOpen = () => {
    sendMessage({ type: MessageType.MSG_OPEN_DASHBOARD, payload: { route: '/' } } as any).catch(() => {});
  };

  return (
    <button
      onClick={handleOpen}
      className="text-xs text-accent hover:underline"
    >
      Open full dashboard →
    </button>
  );
}