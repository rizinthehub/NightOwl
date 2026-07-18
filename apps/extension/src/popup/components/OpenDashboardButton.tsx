import { sendMessage } from '../lib/sendMessage';

export function OpenDashboardButton() {
  const handleOpen = () => {
    sendMessage({ type: 'MSG_OPEN_DASHBOARD', payload: { route: '/' } }).catch(() => {});
  };

  return (
    <button
      onClick={handleOpen}
      className="w-full mx-4 py-2.5 rounded-lg bg-accent-mint text-bg-primary text-sm font-semibold hover:brightness-110 transition-all"
    >
      Open Dashboard
    </button>
  );
}