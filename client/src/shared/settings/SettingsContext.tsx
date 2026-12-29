import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { http } from '../api/http';
import {
  DORREACH_ADDRESS,
  DORREACH_DISPLAY_PHONE,
  DORREACH_EMAIL,
  DORREACH_WHATSAPP_NUMBER,
} from '../../utils/whatsapp';

export interface PublicStoreSettings {
  brand_name: string;
  contact_phone: string;
  farmer_helpline: string;
  whatsapp_number: string;
  contact_email: string;
  business_address: string;
  manual_payment_instructions: string | null;
}

const DEFAULT_PUBLIC_SETTINGS: PublicStoreSettings = {
  brand_name: 'DorReach',
  contact_phone: DORREACH_DISPLAY_PHONE,
  farmer_helpline: DORREACH_DISPLAY_PHONE,
  whatsapp_number: DORREACH_WHATSAPP_NUMBER,
  contact_email: DORREACH_EMAIL,
  business_address: DORREACH_ADDRESS,
  manual_payment_instructions: null,
};

interface SettingsContextValue {
  settings: PublicStoreSettings;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_PUBLIC_SETTINGS,
  refreshSettings: async () => {},
});

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<PublicStoreSettings>(DEFAULT_PUBLIC_SETTINGS);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await http.get<PublicStoreSettings>('/settings/public', {
        skipAuth: true,
        skipRefresh: true,
      });
      if (res.data) {
        setSettings(res.data);
      }
    } catch {
      // Keep non-blocking default display constants if API is offline
    }
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export function useStoreSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}
