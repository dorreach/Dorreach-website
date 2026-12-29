import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useTranslatedText } from '../../i18n';

interface ErrorBannerProps {
  message: string;
  title?: string;
  action?: React.ReactNode;
  className?: string;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  message,
  title,
  action,
  className = '',
}) => {
  const translatedTitle = useTranslatedText(title);
  const translatedMessage = useTranslatedText(message);

  return (
    <div
      role="alert"
      className={`p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5 text-xs sm:text-sm ${className}`}
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
      <div className="flex-1 min-w-0 space-y-0.5">
        {translatedTitle && <div className="font-bold text-rose-900">{translatedTitle}</div>}
        <p className="leading-relaxed">{translatedMessage}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
