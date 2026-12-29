import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from '../features/auth/AuthContext';
import { profileApi } from '../features/profile/api';
import { translationApi } from './api';
import {
  DEFAULT_LANGUAGE,
  DYNAMIC_CACHE_STORAGE_KEY,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  isLanguageCode,
  normalizeLanguage,
  type LanguageCode,
  type LanguageOption,
} from './languages';

import enDict from './translations/en.json';
import hiDict from './translations/hi.json';
import teDict from './translations/te.json';
import mlDict from './translations/ml.json';
import taDict from './translations/ta.json';
import knDict from './translations/kn.json';

import hiPhrases from './phrases/hi.json';
import tePhrases from './phrases/te.json';
import mlPhrases from './phrases/ml.json';
import taPhrases from './phrases/ta.json';
import knPhrases from './phrases/kn.json';

type DictNode = string | { [key: string]: DictNode };

const DICTIONARIES: Record<LanguageCode, DictNode> = {
  en: enDict as DictNode,
  hi: hiDict as DictNode,
  te: teDict as DictNode,
  ml: mlDict as DictNode,
  ta: taDict as DictNode,
  kn: knDict as DictNode,
};

const STATIC_PHRASES: Record<LanguageCode, Record<string, string>> = {
  en: {},
  hi: hiPhrases as Record<string, string>,
  te: tePhrases as Record<string, string>,
  ml: mlPhrases as Record<string, string>,
  ta: taPhrases as Record<string, string>,
  kn: knPhrases as Record<string, string>,
};

const MAX_LOCAL_DYNAMIC_CACHE = 800;

function lookupKey(dict: DictNode, key: string): string | null {
  const parts = key.split('.');
  let cur: DictNode | undefined = dict;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in cur) {
      cur = cur[part];
    } else {
      return null;
    }
  }
  return typeof cur === 'string' ? cur : null;
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  );
}

function loadDynamicCache(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(DYNAMIC_CACHE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function persistDynamicCache(cache: Record<string, string>): void {
  try {
    const entries = Object.entries(cache);
    const trimmed =
      entries.length > MAX_LOCAL_DYNAMIC_CACHE
        ? Object.fromEntries(entries.slice(entries.length - MAX_LOCAL_DYNAMIC_CACHE))
        : cache;
    window.localStorage.setItem(DYNAMIC_CACHE_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors safely.
  }
}

function readStoredLanguage(): LanguageCode | null {
  try {
    const val = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguageCode(val) ? val : null;
  } catch {
    return null;
  }
}

export interface LanguageContextValue {
  language: LanguageCode;
  defaultLanguage: LanguageCode;
  languages: LanguageOption[];
  enabledLanguages: LanguageOption[];
  serviceAvailable: boolean;
  isChanging: boolean;
  cacheVersion: number;
  t: (key: string, vars?: Record<string, string | number>, fallback?: string) => string;
  getCachedTranslation: (text: string | null | undefined, sourceLang?: LanguageCode) => string;
  translateText: (text: string, sourceLang?: LanguageCode) => Promise<string>;
  translateTexts: (texts: string[], sourceLang?: LanguageCode) => Promise<Record<string, string>>;
  changeLanguage: (next: LanguageCode) => Promise<void>;
  refreshLanguagesConfig: () => Promise<void>;
  clearLocalDynamicCache: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, setUser } = useAuth();

  const [language, setLanguage] = useState<LanguageCode>(() => {
    return readStoredLanguage() || DEFAULT_LANGUAGE;
  });
  const [defaultLanguage, setDefaultLanguage] = useState<LanguageCode>(DEFAULT_LANGUAGE);
  const [enabledCodes, setEnabledCodes] = useState<LanguageCode[]>(
    SUPPORTED_LANGUAGES.map((l) => l.code)
  );
  const [serviceAvailable, setServiceAvailable] = useState<boolean>(true);
  const [isChanging, setIsChanging] = useState<boolean>(false);
  const [cacheVersion, setCacheVersion] = useState<number>(0);

  const cacheRef = useRef<Record<string, string>>(loadDynamicCache());
  const inFlightRef = useRef<Map<string, Promise<string>>>(new Map());
  const pendingFlushRef = useRef<number | null>(null);
  const userSyncedRef = useRef<string | null>(null);

  // Reflect active language on <html> element for proper Unicode font & line-height rules.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const refreshLanguagesConfig = useCallback(async () => {
    try {
      const cfg = await translationApi.getLanguages();
      const enabled = cfg.enabled_languages.filter(isLanguageCode);
      const nextEnabled = enabled.length > 0 ? enabled : SUPPORTED_LANGUAGES.map((l) => l.code);
      const nextDefault = isLanguageCode(cfg.default_language)
        ? cfg.default_language
        : DEFAULT_LANGUAGE;

      setEnabledCodes(nextEnabled);
      setDefaultLanguage(nextDefault);
      setServiceAvailable(cfg.service_available);

      setLanguage((cur) => {
        if (nextEnabled.includes(cur)) return cur;
        return nextEnabled.includes(nextDefault) ? nextDefault : nextEnabled[0];
      });
    } catch {
      // Keep bundled language options when backend is unreachable.
    }
  }, []);

  // Load global enabled languages & default language from backend on mount.
  useEffect(() => {
    void refreshLanguagesConfig();
  }, [refreshLanguagesConfig]);

  // Priority: 1. Authenticated user's saved DB preference, 2. localStorage, 3. global default, 4. 'en'
  useEffect(() => {
    if (!isAuthenticated || !user) {
      userSyncedRef.current = null;
      return;
    }
    if (userSyncedRef.current === user.id) return;
    userSyncedRef.current = user.id;

    if (user.preferred_language && isLanguageCode(user.preferred_language)) {
      const pref = normalizeLanguage(user.preferred_language);
      if (enabledCodes.includes(pref)) {
        setLanguage(pref);
        try {
          window.localStorage.setItem(LANGUAGE_STORAGE_KEY, pref);
        } catch {
          // ignore
        }
      }
    } else {
      const stored = readStoredLanguage();
      if (!stored && enabledCodes.includes(defaultLanguage)) {
        setLanguage(defaultLanguage);
      }
    }
  }, [isAuthenticated, user, enabledCodes, defaultLanguage]);

  const scheduleFlush = useCallback(() => {
    if (pendingFlushRef.current !== null) return;
    pendingFlushRef.current = window.setTimeout(() => {
      pendingFlushRef.current = null;
      persistDynamicCache(cacheRef.current);
      setCacheVersion((v) => v + 1);
    }, 60);
  }, []);

  const changeLanguage = useCallback(
    async (next: LanguageCode) => {
      const safeNext = normalizeLanguage(next);
      if (!enabledCodes.includes(safeNext)) return;

      setIsChanging(true);
      setLanguage(safeNext);
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, safeNext);
      } catch {
        // ignore
      }

      if (isAuthenticated && user) {
        try {
          const updated = await profileApi.updateProfile({ preferred_language: safeNext });
          setUser(updated);
        } catch {
          // Keep local preference even if profile sync fails offline.
        }
      }
      setIsChanging(false);
    },
    [enabledCodes, isAuthenticated, user, setUser]
  );

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>, fallback?: string): string => {
      const activeDict = DICTIONARIES[language] || DICTIONARIES.en;
      const found = lookupKey(activeDict, key) ?? lookupKey(DICTIONARIES.en, key);
      const raw = found ?? fallback ?? key;
      return interpolate(raw, vars);
    },
    [language]
  );

  const getCachedTranslation = useCallback(
    (text: string | null | undefined, sourceLang: LanguageCode = 'en'): string => {
      if (!text) return '';
      if (language === sourceLang) return text;
      if (sourceLang === 'en') {
        const bundled = STATIC_PHRASES[language]?.[text];
        if (bundled) return bundled;
      }
      const cacheKey = `${sourceLang}:${language}:${text}`;
      return cacheRef.current[cacheKey] ?? text;
    },
    [language]
  );

  const translateTexts = useCallback(
    async (
      texts: string[],
      sourceLang: LanguageCode = 'en'
    ): Promise<Record<string, string>> => {
      const unique = Array.from(new Set(texts.map((x) => x ?? '').filter((x) => x.trim().length > 0)));
      const map: Record<string, string> = {};
      if (unique.length === 0) return map;

      if (language === sourceLang) {
        unique.forEach((s) => {
          map[s] = s;
        });
        return map;
      }

      const missing: string[] = [];
      for (const item of unique) {
        if (sourceLang === 'en') {
          const bundled = STATIC_PHRASES[language]?.[item];
          if (bundled) {
            map[item] = bundled;
            continue;
          }
        }
        const key = `${sourceLang}:${language}:${item}`;
        if (Object.prototype.hasOwnProperty.call(cacheRef.current, key)) {
          map[item] = cacheRef.current[key];
        } else if (!inFlightRef.current.has(key)) {
          missing.push(item);
        }
      }

      // Send missing strings in batches of 50 without duplicating concurrent requests.
      const chunkSize = 50;
      const tasks: Promise<void>[] = [];
      for (let i = 0; i < missing.length; i += chunkSize) {
        const chunk = missing.slice(i, i + chunkSize);
        let resolveChunk!: (resMap: Record<string, string>) => void;
        const batchPromise = new Promise<Record<string, string>>((resolve) => {
          resolveChunk = resolve;
        });

        for (const item of chunk) {
          const key = `${sourceLang}:${language}:${item}`;
          inFlightRef.current.set(
            key,
            batchPromise.then((rm) => rm[item] ?? item)
          );
        }

        const task = translationApi
          .translateBatch(chunk, language, sourceLang)
          .then((res) => {
            const outMap: Record<string, string> = {};
            for (const entry of res.translations) {
              const key = `${sourceLang}:${language}:${entry.original_text}`;
              outMap[entry.original_text] = entry.translated_text;
              map[entry.original_text] = entry.translated_text;
              if (!entry.fallback) {
                cacheRef.current[key] = entry.translated_text;
              }
            }
            scheduleFlush();
            resolveChunk(outMap);
          })
          .catch(() => {
            const fallbackMap: Record<string, string> = {};
            for (const item of chunk) {
              fallbackMap[item] = item;
              map[item] = item;
            }
            resolveChunk(fallbackMap);
          })
          .finally(() => {
            for (const item of chunk) {
              inFlightRef.current.delete(`${sourceLang}:${language}:${item}`);
            }
          });
        tasks.push(task);
      }

      // Wait for any already in-flight items requested earlier by another component.
      const pendingItems = unique.filter(
        (item) =>
          !Object.prototype.hasOwnProperty.call(map, item) &&
          inFlightRef.current.has(`${sourceLang}:${language}:${item}`)
      );
      await Promise.all([
        ...tasks,
        ...pendingItems.map(async (item) => {
          const p = inFlightRef.current.get(`${sourceLang}:${language}:${item}`);
          map[item] = p ? await p : item;
        }),
      ]);

      return map;
    },
    [language, scheduleFlush]
  );

  const translateText = useCallback(
    async (text: string, sourceLang: LanguageCode = 'en'): Promise<string> => {
      if (!text || !text.trim() || language === sourceLang) return text;
      const res = await translateTexts([text], sourceLang);
      return res[text] ?? text;
    },
    [language, translateTexts]
  );

  const clearLocalDynamicCache = useCallback(() => {
    cacheRef.current = {};
    try {
      window.localStorage.removeItem(DYNAMIC_CACHE_STORAGE_KEY);
    } catch {
      // ignore
    }
    setCacheVersion((v) => v + 1);
  }, []);

  const enabledLanguages = useMemo(
    () => SUPPORTED_LANGUAGES.filter((l) => enabledCodes.includes(l.code)),
    [enabledCodes]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      defaultLanguage,
      languages: [...SUPPORTED_LANGUAGES],
      enabledLanguages,
      serviceAvailable,
      isChanging,
      cacheVersion,
      t,
      getCachedTranslation,
      translateText,
      translateTexts,
      changeLanguage,
      refreshLanguagesConfig,
      clearLocalDynamicCache,
    }),
    [
      language,
      defaultLanguage,
      enabledLanguages,
      serviceAvailable,
      isChanging,
      cacheVersion,
      t,
      getCachedTranslation,
      translateText,
      translateTexts,
      changeLanguage,
      refreshLanguagesConfig,
      clearLocalDynamicCache,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useTranslation(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useTranslation must be used within LanguageProvider');
  }
  return ctx;
}
