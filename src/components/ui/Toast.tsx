import { create } from 'zustand';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import './overlay.css';

export interface Toast {
  id: number;
  message: string;
  detail?: string;
  action?: { label: string; run: () => void };
}

interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, 'id'>) => void;
  dismiss: (id: number) => void;
}

let n = 0;
export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  push: (t) => set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id: ++n }] })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

export const toast = (t: Omit<Toast, 'id'>) => useToasts.getState().push(t);

function ToastItem({ t }: { t: Toast }) {
  const dismiss = useToasts((s) => s.dismiss);
  const timer = useRef<number | undefined>(undefined);
  const start = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => dismiss(t.id), t.action ? 8000 : 5000);
  };
  useEffect(() => {
    start();
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <li className="toast" onMouseEnter={() => window.clearTimeout(timer.current)} onMouseLeave={start} onFocus={() => window.clearTimeout(timer.current)} onBlur={start}>
      <div className="toast__text">
        <strong>{t.message}</strong>
        {t.detail && <span>{t.detail}</span>}
      </div>
      {t.action && (
        <button
          className="toast__action"
          onClick={() => {
            t.action!.run();
            dismiss(t.id);
          }}
        >
          {t.action.label}
        </button>
      )}
      <button className="toast__close" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}>
        <X size={14} aria-hidden="true" />
      </button>
    </li>
  );
}

export function ToastViewport() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <section aria-label="Notifications" className="toasts">
      <ol aria-live="polite" aria-relevant="additions">
        {toasts.map((t) => (
          <ToastItem key={t.id} t={t} />
        ))}
      </ol>
    </section>
  );
}
