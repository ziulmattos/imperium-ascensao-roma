import { useGameStore } from '@/store/gameStore';

export function ToastContainer() {
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center pointer-events-none">
      {toasts.map((toast) => (
        <button
          key={toast.id}
          type="button"
          onClick={() => dismissToast(toast.id)}
          className={`pointer-events-auto px-5 py-2.5 rounded-sm font-serif text-sm shadow-xl border transition ${
            toast.kind === 'success'
              ? 'bg-olive-900/95 border-gold-400 text-ivory-100'
              : toast.kind === 'warning'
                ? 'bg-imperial-900/95 border-gold-400 text-ivory-100'
                : 'surface-warroom border-bronze-400 text-ivory-100'
          }`}
        >
          {toast.text}
        </button>
      ))}
    </div>
  );
}
