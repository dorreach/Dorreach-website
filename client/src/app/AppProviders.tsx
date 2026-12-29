import React from 'react';
import { SettingsProvider } from '../shared/settings/SettingsContext';
import { AuthProvider } from '../features/auth/AuthContext';
import { LanguageProvider } from '../i18n';
import { CartProvider } from '../context/CartContext';
import { CookieConsentProvider } from '../shared/consent/CookieConsentContext';

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <CookieConsentProvider>
      <SettingsProvider>
        <AuthProvider>
          <LanguageProvider>
            <CartProvider>{children}</CartProvider>
          </LanguageProvider>
        </AuthProvider>
      </SettingsProvider>
    </CookieConsentProvider>
  );
};
