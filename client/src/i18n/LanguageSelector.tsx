import React, { useEffect, useRef, useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useTranslation } from './LanguageContext';
import { getLanguageMeta } from './languages';

interface LanguageSelectorProps {
  variant?: 'navbar' | 'mobile' | 'admin';
  align?: 'left' | 'right';
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  variant = 'navbar',
  align = 'right',
}) => {
  const { language, enabledLanguages, changeLanguage, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const currentMeta = getLanguageMeta(language);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  if (variant === 'mobile') {
    return (
      <div className="rounded-xl border border-[#123F27]/12 bg-white p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#123F27]">
          <Globe className="w-4 h-4 text-[#4D8B38]" />
          <span>{t('common.language')}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {enabledLanguages.map((opt) => {
            const active = opt.code === language;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => void changeLanguage(opt.code)}
                className={`flex items-center justify-between gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#123F27] text-white'
                    : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
                }`}
              >
                <span className="truncate">{opt.nativeName}</span>
                {active && <Check className="w-3.5 h-3.5 text-[#D9B65D] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={variant === 'admin' ? 'admin-language-selector-btn' : 'navbar-language-selector-btn'}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={t('common.selectLanguage')}
        className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full bg-white border border-[#123F27]/15 text-xs font-bold text-[#123F27] hover:bg-[#EAF3DF] hover:border-[#4D8B38] transition-all shadow-2xs cursor-pointer whitespace-nowrap ${
          variant === 'admin' ? 'px-2.5' : ''
        }`}
      >
        <Globe className="w-4 h-4 text-[#4D8B38] shrink-0" />
        <span className="hidden sm:inline max-w-[74px] truncate">{currentMeta.nativeName}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#687269] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#123F27]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('common.selectLanguage')}
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-[#123F27]/12 p-1.5 space-y-0.5 z-50`}
        >
          {enabledLanguages.map((opt) => {
            const active = opt.code === language;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={active}
                id={`lang-option-${opt.code}`}
                onClick={() => {
                  setOpen(false);
                  void changeLanguage(opt.code);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EAF3DF] text-[#123F27]'
                    : 'text-[#202820] hover:bg-[#FAF8EF]'
                }`}
              >
                <span className="flex flex-col items-start">
                  <span className="text-[13px] leading-snug">{opt.nativeName}</span>
                  {opt.code !== 'en' && (
                    <span className="text-[10px] font-normal text-[#687269]">{opt.name}</span>
                  )}
                </span>
                {active && <Check className="w-4 h-4 text-[#4D8B38] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
