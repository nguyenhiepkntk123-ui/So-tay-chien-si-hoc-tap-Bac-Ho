import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="fixed top-20 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === 'error'
            ? 'bg-red-950 text-red-50 border-red-700'
            : toast.type === 'info'
            ? 'bg-slate-900 text-slate-50 border-slate-700'
            : 'bg-army-olive text-amber-50 border-flag-gold/60';

        const Icon =
          toast.type === 'error'
            ? AlertTriangle
            : toast.type === 'info'
            ? Info
            : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-fade-in flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-xs leading-relaxed ${styles}`}
          >
            <Icon className="w-4 h-4 mt-0.5 flex-shrink-0 text-flag-yellow" />
            <p className="flex-1 font-medium">{toast.message}</p>
            <button
              onClick={() => onDismiss(toast.id)}
              className="opacity-70 hover:opacity-100 transition p-0.5"
              aria-label="Đóng thông báo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
