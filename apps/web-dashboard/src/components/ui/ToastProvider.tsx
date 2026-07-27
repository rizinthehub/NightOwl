import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';

interface ToastItem {
  id: number;
  kind: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface ToastContextValue {
  push: (toast: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

// Left accent stripe color per toast kind
const KIND_STRIPE: Record<string, string> = {
  success: '#5EEAD4', // accent / status-success
  error: '#F87171',   // danger / status-error
  info: '#5EEAD4',    // accent
  warning: '#F5B74C', // warning
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const push = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { ...toast, id }]);
    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ push, dismiss }}>
      {children}

      {/* Toast portal — bottom-right corner */}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center bg-bg-overlay border border-border-default rounded-md px-4 py-3 text-sm font-medium text-text-primary shadow-lg cursor-pointer transition-opacity animate-fade-in"
            style={{
              borderLeftWidth: '3px',
              borderLeftColor: KIND_STRIPE[t.kind],
            }}
            onClick={() => dismiss(t.id)}
            role="status"
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}