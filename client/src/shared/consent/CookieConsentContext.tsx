import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export const COOKIE_CONSENT_STORAGE_KEY = 'dorreach_cookie_consent_v1';
const CONSENT_VERSION = 1;

export type CookieConsentChoice = 'essential' | 'all';

export interface StoredCookieConsent {
  choice: CookieConsentChoice;
  version: number;
  updatedAt: string;
}

interface CookieConsentContextValue {
  consent: StoredCookieConsent | null;
  bannerVisible: boolean;
  acceptAll: () => void;
  acceptEssentialOnly: () => void;
  openPreferences: () => void;
  closeBanner: () => void;
  canLoadNonEssential: boolean;
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

function readStoredConsent(): StoredCookieConsent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCookieConsent>;
    if (
      (parsed.choice === 'essential' || parsed.choice === 'all') &&
      parsed.version === CONSENT_VERSION &&
      typeof parsed.updatedAt === 'string'
    ) {
      return {
        choice: parsed.choice,
        version: parsed.version,
        updatedAt: parsed.updatedAt,
      };
    }
  } catch {
    // Ignore malformed localStorage value
  }
  return null;
}

function writeStoredConsent(choice: CookieConsentChoice): StoredCookieConsent {
  const record: StoredCookieConsent = {
    choice,
    version: CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore quota errors safely
    }
  }
  return record;
}

/**
 * Helper for gating any future non-essential third-party script behind user consent.
 */
export function hasNonEssentialConsent(): boolean {
  return readStoredConsent()?.choice === 'all';
}

export function loadScriptWithConsent(src: string, attrs?: Record<string, string>): Promise<boolean> {
  if (typeof document === 'undefined' || !hasNonEssentialConsent()) {
    return Promise.resolve(false);
  }
  const existing = document.querySelector(`script[src="${src}"]`);
  if (existing) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => script.setAttribute(k, v));
    }
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CookieConsentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [consent, setConsent] = useState<StoredCookieConsent | null>(() => readStoredConsent());
  const [isOpen, setIsOpen] = useState<boolean>(() => readStoredConsent() === null);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === COOKIE_CONSENT_STORAGE_KEY) {
        const next = readStoredConsent();
        setConsent(next);
        setIsOpen(next === null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const acceptAll = useCallback(() => {
    const saved = writeStoredConsent('all');
    setConsent(saved);
    setIsOpen(false);
  }, []);

  const acceptEssentialOnly = useCallback(() => {
    const saved = writeStoredConsent('essential');
    setConsent(saved);
    setIsOpen(false);
  }, []);

  const openPreferences = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeBanner = useCallback(() => {
    if (consent !== null) {
      setIsOpen(false);
    }
  }, [consent]);

  const value = useMemo<CookieConsentContextValue>(
    () => ({
      consent,
      bannerVisible: isOpen,
      acceptAll,
      acceptEssentialOnly,
      openPreferences,
      closeBanner,
      canLoadNonEssential: consent?.choice === 'all',
    }),
    [consent, isOpen, acceptAll, acceptEssentialOnly, openPreferences, closeBanner]
  );

  return (
    <CookieConsentContext.Provider value={value}>{children}</CookieConsentContext.Provider>
  );
};

export function useCookieConsent(): CookieConsentContextValue {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) {
    throw new Error('useCookieConsent must be used within a CookieConsentProvider.');
  }
  return ctx;
}
