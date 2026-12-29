import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { profileApi } from '../api';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner } from '../../../shared/components';
import { useTranslation } from '../../../i18n';

export const ChangePasswordPage: React.FC = () => {
  const { logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError(t('auth.validation.passwordMin'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('auth.validation.passwordMismatch'));
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      await profileApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setDoneMsg(t('account.passwordChanged'));
      setTimeout(async () => {
        await logout();
        navigate('/login', { replace: true });
      }, 1400);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.somethingWentWrong'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-[#123F27]/12 p-6 sm:p-8 space-y-6 max-w-xl">
      <div>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
          {t('account.changePassword')}
        </h1>
        <p className="text-xs sm:text-sm text-[#687269]">
          {t('account.passwordChanged') === doneMsg ? '' : t('auth.createSubtitle')}
        </p>
      </div>

      {error && <ErrorBanner message={error} />}
      {doneMsg && (
        <div className="p-3 rounded-2xl bg-[#EAF3DF] text-[#123F27] text-xs sm:text-sm flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#4D8B38]" />
          <span>{doneMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-[#123F27]">{t('account.currentPassword')}</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-bold text-[#123F27]">{t('account.newPassword')}</label>
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-bold text-[#123F27]">{t('account.confirmNewPassword')}</label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
          />
        </div>
        <Button type="submit" isLoading={isSaving} disabled={Boolean(doneMsg)}>
          {t('common.saveChanges')}
        </Button>
      </form>
    </div>
  );
};
