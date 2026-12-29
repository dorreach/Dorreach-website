import React from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { Button, Loader } from '../shared/components';
import { useTranslatedList, useTranslation } from '../i18n';

export const RequireAuth: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const tr = useTranslatedList(['Checking your session...']);

  if (isLoading) {
    return <Loader fullPage label={tr('Checking your session...')} />;
  }
  if (!isAuthenticated) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return children ? <>{children}</> : <Outlet />;
};

export const RequireAdmin: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();
  const tr = useTranslatedList([
    'Verifying admin access...',
    'Admin Access Required',
    'Your account does not have permission to access the DorReach admin panel.',
    'Back to Storefront',
  ]);

  if (isLoading) {
    return <Loader fullPage label={tr('Verifying admin access...')} />;
  }
  if (!isAuthenticated) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (!isAdmin) {
    return (
      <div className="min-h-[65vh] bg-[#FAF8EF] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#123F27]/12 p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-serif-display text-2xl font-bold text-[#123F27]">
            {tr('Admin Access Required')}
          </h1>
          <p className="text-xs sm:text-sm text-[#687269]">
            {tr('Your account does not have permission to access the DorReach admin panel.')}
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <Link to="/">
              <Button variant="primary" size="sm">{tr('Back to Storefront')}</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return children ? <>{children}</> : <Outlet />;
};

export const GuestOnly: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const { t } = useTranslation();

  if (isLoading) {
    return <Loader fullPage label={t('common.loading')} />;
  }
  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin' : '/account'} replace />;
  }
  return children ? <>{children}</> : <Outlet />;
};
