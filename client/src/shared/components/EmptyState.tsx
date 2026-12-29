import React from 'react';
import { Inbox } from 'lucide-react';
import { useTranslatedText } from '../../i18n';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
}) => {
  const translatedTitle = useTranslatedText(title);
  const translatedDesc = useTranslatedText(description);

  return (
    <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#123F27]/12 text-center space-y-4">
      <div className="w-14 h-14 rounded-full bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center mx-auto">
        {icon || <Inbox className="w-6 h-6" />}
      </div>
      <div className="space-y-1.5 max-w-md mx-auto">
        <h3 className="font-serif-display text-xl font-bold text-[#123F27]">{translatedTitle}</h3>
        {translatedDesc && <p className="text-xs sm:text-sm text-[#687269]">{translatedDesc}</p>}
      </div>
      {action && <div className="pt-1 flex items-center justify-center gap-2">{action}</div>}
    </div>
  );
};
