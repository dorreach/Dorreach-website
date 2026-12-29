import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Leaf, ArrowRight, Mail, Phone, User, Lock } from 'lucide-react';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner } from '../../../shared/components';
import { useAuth } from '../AuthContext';
import { useTranslation } from '../../../i18n';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setError(t('auth.validation.nameMin'));
      return;
    }
    if (!cleanEmail && !cleanPhone) {
      setError(t('auth.validation.contactRequired'));
      return;
    }
    if (password.length < 8) {
      setError(t('auth.validation.passwordMin'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.validation.passwordMismatch'));
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await register({
        name: cleanName,
        email: cleanEmail || undefined,
        phone: cleanPhone || undefined,
        password,
      });
      const safeNext = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : null;
      navigate(safeNext || '/account', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError(t('auth.validation.registerFailed'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF8EF] min-h-[75vh] py-12 sm:py-16 px-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#123F27]/12 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold uppercase tracking-wider">
            <Leaf className="w-3.5 h-3.5 text-[#4D8B38]" />
            <span>{t('auth.pantryAccountBadge')}</span>
          </span>
          <h1 className="font-serif-display text-3xl font-bold text-[#123F27]">
            {t('auth.createTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-[#687269]">
            {t('auth.createSubtitle')}
          </p>
        </div>

        {error && <ErrorBanner message={error} />}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="register-name" className="block text-xs font-bold text-[#123F27]">
              {t('auth.fullNameLabel')}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#687269] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('auth.fullNamePlaceholder')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm text-[#202820] focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="register-email" className="block text-xs font-bold text-[#123F27]">
                {t('auth.emailLabel')} <span className="font-normal text-[#687269]">{t('auth.emailHint')}</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#687269] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm text-[#202820] focus:border-[#4D8B38] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-phone" className="block text-xs font-bold text-[#123F27]">
                {t('auth.phoneLabel')} <span className="font-normal text-[#687269]">{t('auth.phoneHint')}</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#687269] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="register-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('auth.phonePlaceholder')}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm text-[#202820] focus:border-[#4D8B38] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-password" className="block text-xs font-bold text-[#123F27]">
              {t('auth.newPasswordLabel')} <span className="font-normal text-[#687269]">{t('auth.newPasswordHint')}</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#687269] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.newPasswordPlaceholder')}
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm text-[#202820] focus:border-[#4D8B38] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#687269] hover:text-[#123F27] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-confirm" className="block text-xs font-bold text-[#123F27]">
              {t('auth.confirmPasswordLabel')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#687269] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="register-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm text-[#202820] focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <Button
            id="register-submit-btn"
            type="submit"
            size="lg"
            isLoading={isSubmitting}
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="w-full mt-2"
          >
            {t('auth.createAccountBtn')}
          </Button>
        </form>

        <div className="pt-4 border-t border-[#123F27]/10 text-center text-xs text-[#687269]">
          {t('auth.alreadyHaveAccount')}{' '}
          <Link
            to={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
            className="font-bold text-[#123F27] hover:text-[#4D8B38] underline underline-offset-4"
          >
            {t('auth.signInLink')}
          </Link>
        </div>
      </div>
    </div>
  );
};
