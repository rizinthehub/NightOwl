import { useEffect, useState } from 'react';
import { TOAST_DURATION_MS, TOAST_ERROR_DURATION_MS } from 'nightowl-shared-tokens';

export interface ToastMessage {
  id: string;
  kind: 'success' | 'error' | 'info';
  message: string;
}

interface ToastProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const duration = toast.kind === 'error' ? TOAST_ERROR_DURATION_MS : TOAST_DURATION_MS;
    const dismissTimer = setTimeout(() => {
      setExiting(true);
      setTimeout(() => onDismiss(toast.id), 200);
    }, duration);
    return () => clearTimeout(dismissTimer);
  }, [toast, onDismiss]);

  const bgClass =
    toast.kind === 'success'
      ? 'bg-status-success/15 border-status-success/30 text-status-success'
      : toast.kind === 'error'
        ? 'bg-status-error/15 border-status-error/30 text-status-error'
        : 'bg-accent/15 border-accent/30 text-accent';

  return (
    <div
      className={`px-3 py-2 rounded-md border text-xs font-medium ${bgClass} transition-all duration-200 ${
        exiting ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'
      }`}
    >
      {toast.message}
    </div>
  );
}

let toastCounter = 0;
export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  function push(kind: ToastMessage['kind'], message: string) {
    const id = `toast-${++toastCounter}`;
    setToasts((prev) => [...prev, { id, kind, message }]);
  }

  function dismiss(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  return { toasts, push, dismiss };
}