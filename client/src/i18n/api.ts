import { http } from '../shared/api/http';
import type { LanguageCode } from './languages';

export interface BackendLanguageEntry {
  code: LanguageCode;
  name: string;
  native_name: string;
  direction: 'ltr' | 'rtl';
  enabled: boolean;
  is_default: boolean;
}

export interface LanguagesConfigResponse {
  languages: BackendLanguageEntry[];
  default_language: LanguageCode;
  enabled_languages: LanguageCode[];
  engine: string;
  service_available: boolean;
}

export interface TranslateSingleResponse {
  original_text: string;
  translated_text: string;
  source_lang: string;
  target_lang: string;
  cached: boolean;
  fallback: boolean;
  engine: string;
}

export interface TranslateBatchItem {
  original_text: string;
  translated_text: string;
  cached: boolean;
  fallback: boolean;
}

export interface TranslateBatchResponse {
  translations: TranslateBatchItem[];
  source_lang: string;
  target_lang: string;
  engine: string;
  cache_hits: number;
}

export interface AdminLanguageRow {
  code: LanguageCode;
  name: string;
  native_name: string;
  enabled: boolean;
  is_default: boolean;
  cached_entries: number;
}

export interface AdminTranslationStatus {
  engine: string;
  argos_evaluated: boolean;
  argos_limitation: string;
  translation_enabled: boolean;
  model_dir: string;
  model_present: boolean;
  model_loaded: boolean;
  load_error: string | null;
  default_language: LanguageCode;
  enabled_languages: LanguageCode[];
  languages: AdminLanguageRow[];
  cache_entries: number;
  memory_cache_entries: number;
  failure_count: number;
  updated_at: string | null;
  updated_by: string | null;
}

export interface TranslationFailureEntry {
  id: string;
  source_lang: string;
  target_lang: string;
  sample_text: string;
  reason: string;
  created_at: string | null;
}

export const translationApi = {
  async getLanguages(): Promise<LanguagesConfigResponse> {
    const res = await http.get<LanguagesConfigResponse>('/translation/languages', {
      skipAuth: true,
    });
    return res.data;
  },

  async translateText(
    text: string,
    targetLang: LanguageCode,
    sourceLang: LanguageCode = 'en'
  ): Promise<TranslateSingleResponse> {
    const res = await http.post<TranslateSingleResponse>(
      '/translation/translate',
      { text, target_lang: targetLang, source_lang: sourceLang },
      { skipAuth: true }
    );
    return res.data;
  },

  async translateBatch(
    texts: string[],
    targetLang: LanguageCode,
    sourceLang: LanguageCode = 'en'
  ): Promise<TranslateBatchResponse> {
    const res = await http.post<TranslateBatchResponse>(
      '/translation/batch',
      { texts, target_lang: targetLang, source_lang: sourceLang },
      { skipAuth: true }
    );
    return res.data;
  },

  async getAdminStatus(): Promise<AdminTranslationStatus> {
    const res = await http.get<AdminTranslationStatus>('/admin/translation/status');
    return res.data;
  },

  async updateAdminSettings(payload: {
    default_language?: LanguageCode;
    enabled_languages?: LanguageCode[];
  }): Promise<AdminTranslationStatus> {
    const res = await http.patch<AdminTranslationStatus>('/admin/translation/settings', payload);
    return res.data;
  },

  async getFailures(limit = 50): Promise<TranslationFailureEntry[]> {
    const res = await http.get<TranslationFailureEntry[]>('/admin/translation/failures', {
      params: { limit },
    });
    return res.data;
  },

  async clearCache(targetLang?: LanguageCode): Promise<{ db_deleted: number; memory_deleted: number }> {
    const res = await http.post<{ db_deleted: number; memory_deleted: number }>(
      '/admin/translation/cache/clear',
      targetLang ? { target_lang: targetLang } : {}
    );
    return res.data;
  },
};
