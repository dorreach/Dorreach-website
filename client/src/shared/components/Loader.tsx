import React from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslatedText, useTranslation } from '../../i18n';

interface LoaderProps {
  label?: string;
  fullPage?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Loader: React.FC<LoaderProps> = ({
  label,
  fullPage = false,
  size = 'md',
}) => {
  const { t } = useTranslation();
  const translatedLabel = useTranslatedText(label);
  const displayLabel = label === undefined ? t('common.loading') : translatedLabel;
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';

  const content = (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-2.5 text-[#123F27]"
    >
      <Loader2 className={`${iconSize} animate-spin text-[#4D8B38]`} />
      {displayLabel && <span className="text-xs sm:text-sm font-medium text-[#687269]">{displayLabel}</span>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-[55vh] flex items-center justify-center px-4 py-12 bg-[#FAF8EF]">
        {content}
      </div>
    );
  }

  return <div className="py-8 flex items-center justify-center">{content}</div>;
};
