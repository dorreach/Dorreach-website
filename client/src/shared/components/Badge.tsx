import React from 'react';

type BadgeTone = 'green' | 'forest' | 'gold' | 'amber' | 'rose' | 'neutral' | 'blue';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  green: 'bg-[#EAF3DF] text-[#123F27] border-[#4D8B38]/25',
  forest: 'bg-[#123F27] text-white border-[#123F27]',
  gold: 'bg-[#D9B65D]/25 text-[#202820] border-[#D9B65D]/60',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  neutral: 'bg-[#FAF8EF] text-[#687269] border-[#123F27]/12',
  blue: 'bg-sky-50 text-sky-800 border-sky-200',
};

export const Badge: React.FC<BadgeProps> = ({ children, tone = 'green', className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
};
