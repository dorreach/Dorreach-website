import React from 'react';
import { SettingsProvider } from '../shared/settings/SettingsContext';
import { AuthProvider } from '../features/auth/AuthContext';
import { LanguageProvider } from '../i18n';
import { CartProvider } from '../context/CartContext';

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <SettingsProvider>
      <AuthProvider>
        <LanguageProvider>
          <CartProvider>{children}</CartProvider>
        </LanguageProvider>
      </AuthProvider>
    </SettingsProvider>
  );
};
