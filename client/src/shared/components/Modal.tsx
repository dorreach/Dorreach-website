import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  children,
  footer,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B301D]/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
    >
      <div
        className={`w-full ${maxWidthClass} bg-[#FAF8EF] rounded-2xl sm:rounded-3xl shadow-2xl border border-[#123F27]/15 overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[90vh]`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || subtitle) && (
          <div className="bg-white px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#123F27]/10 flex items-start justify-between gap-2.5 sm:gap-3 shrink-0">
            <div className="min-w-0">
              {title && (
                <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27] leading-snug">{title}</h2>
              )}
              {subtitle && <p className="text-[11px] sm:text-xs text-[#687269] mt-0.5 break-words">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-8 h-8 rounded-full bg-[#EAF3DF]/80 hover:bg-[#EAF3DF] text-[#123F27] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div className="bg-white px-4 sm:px-5 py-3 sm:py-3.5 border-t border-[#123F27]/10 flex flex-wrap items-center justify-end gap-2 sm:gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
