import React, { useEffect, useMemo } from 'react';
import { useTranslation } from './LanguageContext';
import type { LanguageCode } from './languages';

/**
 * Translate a single dynamic string (e.g. product title, category, API error)
 * using the cached backend NLLB-200 translator without blocking initial render.
 */
export function useTranslatedText(
  text: string | null | undefined,
  sourceLang: LanguageCode = 'en'
): string {
  const { language, getCachedTranslation, translateTexts, cacheVersion } = useTranslation();

  useEffect(() => {
    if (!text || !text.trim() || language === sourceLang) return;
    void translateTexts([text], sourceLang);
  }, [text, language, sourceLang, translateTexts]);

  return useMemo(
    () => getCachedTranslation(text, sourceLang),
    [text, sourceLang, getCachedTranslation, cacheVersion]
  );
}

/**
 * Batch-translate an array of dynamic strings in one API request and return
 * a synchronous lookup helper that reads from cache immediately.
 */
export function useTranslatedList(
  texts: Array<string | null | undefined>,
  sourceLang: LanguageCode = 'en'
): (raw: string | null | undefined) => string {
  const { language, getCachedTranslation, translateTexts, cacheVersion } = useTranslation();
  const signature = texts
    .filter((t): t is string => Boolean(t && t.trim()))
    .join('\u0001');

  useEffect(() => {
    if (!signature || language === sourceLang) return;
    const unique = Array.from(new Set(signature.split('\u0001')));
    void translateTexts(unique, sourceLang);
  }, [signature, language, sourceLang, translateTexts]);

  return useMemo(
    () => (raw: string | null | undefined) => getCachedTranslation(raw, sourceLang),
    [getCachedTranslation, sourceLang, cacheVersion]
  );
}

interface TranslatedTextProps {
  text: string | null | undefined;
  sourceLang?: LanguageCode;
  className?: string;
  as?: 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3';
}

export const TranslatedText: React.FC<TranslatedTextProps> = ({
  text,
  sourceLang = 'en' as LanguageCode,
  className,
  as = 'span',
}) => {
  const translated = useTranslatedText(text, sourceLang as LanguageCode);
  const Tag = as;
  return <Tag className={className}>{translated}</Tag>;
};
