import type { ReactNode } from 'react';
import { CloseIcon } from '@/components/icons/RomanIcons';
import { ptBR } from '@/localization/pt-BR';

interface ModalFrameProps {
  testId: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
}

export function ModalFrame({
  testId,
  title,
  subtitle,
  onClose,
  children,
  footer,
  maxWidthClass = 'max-w-4xl',
}: ModalFrameProps) {
  return (
    <div
      data-testid={testId}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-warroom-950/75 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[88vh] flex flex-col surface-marble surface-bronze-frame roman-ornate-frame rounded-sm overflow-hidden`}
      >
        <div className="px-6 py-4 bg-gradient-to-b from-warroom-800 to-warroom-950 text-ivory-100 border-b-2 border-gold-500/80 shadow-md flex items-start justify-between shrink-0 relative z-10">
          <div>
            <h2 className="font-display text-2xl font-bold text-gold-300 leading-tight tracking-[0.06em]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-marble-300 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            data-testid={`btn-close-${testId}`}
            onClick={onClose}
            className="p-1.5 text-marble-300 hover:text-gold-300 transition rounded-sm border border-transparent hover:border-bronze-600"
            aria-label={ptBR.common.close}
          >
            <CloseIcon size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto roman-scroll p-6 relative z-10">{children}</div>
        {footer && (
          <div className="px-6 py-3.5 bg-parchment-300/95 border-t border-bronze-600/80 shrink-0 relative z-10">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
