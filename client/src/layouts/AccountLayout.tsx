import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Package, User, MapPin, KeyRound, LogOut } from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { useTranslation } from '../i18n';

export const AccountLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const accountTabs = [
    { label: t('account.myOrders'), to: '/account/orders', icon: Package },
    { label: t('account.profile'), to: '/account/profile', icon: User },
    { label: t('account.addresses'), to: '/account/addresses', icon: MapPin },
    { label: t('account.changePassword'), to: '/account/password', icon: KeyRound },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="bg-[#FAF8EF] min-h-[75vh] py-5 sm:py-10 lg:py-12">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start">
        <aside className="lg:col-span-3 bg-white rounded-2xl sm:rounded-3xl border border-[#123F27]/12 p-3.5 sm:p-5 space-y-3 sm:space-y-4 lg:sticky lg:top-24">
          <div className="pb-2.5 sm:pb-3 border-b border-[#123F27]/10">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#4D8B38]">
              {t('account.customerAccount')}
            </div>
            <div className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27] truncate mt-0.5">
              {user?.name}
            </div>
            <div className="text-[11px] sm:text-xs text-[#687269] truncate">
              {user?.email || user?.phone}
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0" aria-label="Account Navigation">
            {accountTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-full lg:rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#123F27] text-white'
                        : 'bg-[#FAF8EF] lg:bg-transparent text-[#202820] hover:bg-[#EAF3DF] hover:text-[#123F27]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-full lg:rounded-xl text-xs sm:text-sm font-semibold bg-rose-50/70 lg:bg-transparent text-rose-700 hover:bg-rose-50 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>{t('account.signOut')}</span>
            </button>
          </nav>
        </aside>

        <div className="lg:col-span-9 min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
};
