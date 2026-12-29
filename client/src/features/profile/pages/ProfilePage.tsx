import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { profileApi } from '../api';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner } from '../../../shared/components';
import { useTranslation, type LanguageCode } from '../../../i18n';

export const ProfilePage: React.FC = () => {
  const { user, setUser } = useAuth();
  const { t, language, enabledLanguages, changeLanguage } = useTranslation();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [preferredLang, setPreferredLang] = useState<LanguageCode>(language);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      const updated = await profileApi.updateProfile({
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        preferred_language: preferredLang,
      });
      setUser(updated);
      if (preferredLang !== language) {
        await changeLanguage(preferredLang);
      }
      setSuccess(t('account.profileSaved'));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.somethingWentWrong'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-[#123F27]/12 p-6 sm:p-8 space-y-6 max-w-2xl">
      <div>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
          {t('account.profile')}
        </h1>
        <p className="text-xs sm:text-sm text-[#687269]">
          {t('account.profileSubtitle')}
        </p>
      </div>

      {error && <ErrorBanner message={error} />}
      {success && (
        <div className="p-3 rounded-2xl bg-[#EAF3DF] text-[#123F27] text-xs sm:text-sm flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#4D8B38]" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-[#123F27]">{t('auth.fullNameLabel').replace(' *', '')}</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-bold text-[#123F27]">{t('auth.emailLabel')}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-bold text-[#123F27]">{t('auth.phoneLabel')}</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t('auth.phonePlaceholder')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-bold text-[#123F27]">{t('account.preferredLanguage')}</label>
          <select
            value={preferredLang}
            onChange={(e) => setPreferredLang(e.target.value as LanguageCode)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-semibold text-[#123F27] focus:border-[#4D8B38] focus:outline-none"
          >
            {enabledLanguages.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.nativeName} ({opt.name})
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" isLoading={isSaving}>
          {t('common.saveChanges')}
        </Button>
      </form>
    </div>
  );
};
