import { useGameStore } from '@/store/gameStore';

export function ToastContainer() {
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);
  const screen = useGameStore((s) => s.screen);

  if (toasts.length === 0) return null;

  const isBattle = screen === 'battle';

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center pointer-events-none ${
        isBattle ? 'bottom-[204px]' : 'bottom-6'
      }`}
    >
      {toasts.map((toast) => (
        <button
          key={toast.id}
          type="button"
          onClick={() => dismissToast(toast.id)}
          className={`pointer-events-auto rounded-sm font-serif shadow-xl border transition ${
            isBattle ? 'px-4 py-1.5 text-xs' : 'px-5 py-2.5 text-sm'
          } ${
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
