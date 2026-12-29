import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Leaf, ArrowRight, Lock, UserCheck } from 'lucide-react';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner } from '../../../shared/components';
import { useAuth } from '../AuthContext';
import { useTranslation } from '../../../i18n';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError(t('auth.loginRequiredError'));
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const user = await login({ identifier: identifier.trim(), password });
      const safeNext = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : null;
      if (safeNext) {
        navigate(safeNext, { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/account', { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError(t('auth.loginFailedError'));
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
            <span>{t('brand.tagline')}</span>
          </span>
          <h1 className="font-serif-display text-3xl font-bold text-[#123F27]">
            {t('auth.welcomeBack')}
          </h1>
          <p className="text-xs sm:text-sm text-[#687269]">
            {t('auth.loginSubtitle')}
          </p>
        </div>

        {error && <ErrorBanner message={error} />}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="login-identifier" className="block text-xs font-bold text-[#123F27]">
              {t('auth.identifierLabel')}
            </label>
            <div className="relative">
              <UserCheck className="w-4 h-4 text-[#687269] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t('auth.identifierPlaceholder')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm text-[#202820] focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-bold text-[#123F27]">
              {t('auth.passwordLabel')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#687269] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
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

          <Button
            id="login-submit-btn"
            type="submit"
            size="lg"
            isLoading={isSubmitting}
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="w-full mt-2"
          >
            {t('auth.signInBtn')}
          </Button>
        </form>

        <div className="pt-4 border-t border-[#123F27]/10 text-center text-xs text-[#687269]">
          {t('auth.newToDorReach')}{' '}
          <Link
            to={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}
            className="font-bold text-[#123F27] hover:text-[#4D8B38] underline underline-offset-4"
          >
            {t('auth.createAccountLink')}
          </Link>
        </div>
      </div>
    </div>
  );
};
