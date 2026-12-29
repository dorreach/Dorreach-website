export type LanguageCode = 'en' | 'hi' | 'te' | 'ml' | 'ta' | 'kn';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  direction: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', direction: 'ltr' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', direction: 'ltr' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', direction: 'ltr' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', direction: 'ltr' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', direction: 'ltr' },
] as const;

export const LANGUAGE_STORAGE_KEY = 'dorreach_language';
export const DYNAMIC_CACHE_STORAGE_KEY = 'dorreach_translation_cache_v1';

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

export function isLanguageCode(value: string | null | undefined): value is LanguageCode {
  if (!value) return false;
  const cleaned = value.trim().toLowerCase().split('-')[0];
  return SUPPORTED_LANGUAGES.some((lang) => lang.code === cleaned);
}

export function normalizeLanguage(value: string | null | undefined): LanguageCode {
  if (!value) return DEFAULT_LANGUAGE;
  const cleaned = value.trim().toLowerCase().split('-')[0];
  return isLanguageCode(cleaned) ? cleaned : DEFAULT_LANGUAGE;
}

export function getLanguageMeta(code: LanguageCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}
