import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../types/api';
import { useTranslation } from '../../i18n';

interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({ meta, onPageChange }) => {
  const { t } = useTranslation();
  if (meta.total_pages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, meta.page - 2);
  const end = Math.min(meta.total_pages, meta.page + 2);
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 pt-4"
    >
      <span className="text-xs text-[#687269]">
        {t('common.pageOf', { page: meta.page, total: meta.total_pages })} •{' '}
        {t('common.showingResults', { count: meta.total })}
      </span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(meta.page - 1)}
          disabled={meta.page <= 1}
          aria-label={t('common.previous')}
          className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-full bg-white border border-[#123F27]/15 text-xs font-bold text-[#123F27] hover:bg-[#EAF3DF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('common.previous')}</span>
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === meta.page ? 'page' : undefined}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              p === meta.page
                ? 'bg-[#123F27] text-white'
                : 'bg-white border border-[#123F27]/15 text-[#123F27] hover:bg-[#EAF3DF]'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(meta.page + 1)}
          disabled={meta.page >= meta.total_pages}
          aria-label={t('common.next')}
          className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-full bg-white border border-[#123F27]/15 text-xs font-bold text-[#123F27] hover:bg-[#EAF3DF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <span className="hidden sm:inline">{t('common.next')}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </nav>
  );
};
