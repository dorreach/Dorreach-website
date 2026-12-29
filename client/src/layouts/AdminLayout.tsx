import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Boxes,
  FolderTree,
  ClipboardList,
  Users,
  Settings,
  Languages,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Mail,
  MessageSquareQuote,
  FileSpreadsheet,
  Sprout,
  Warehouse,
  BookOpen,
} from 'lucide-react';
import { DorReachLogo } from '../components/DorReachLogo';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { useAuth } from '../features/auth/AuthContext';
import { LanguageSelector, useTranslatedList, useTranslation } from '../i18n';
import { adminLeadsApi } from '../admin/leads/api';
import type { LeadBadgeCounts } from '../admin/leads/types';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'LEADS',
    'CONTENT',
    'Catalog Enquiries',
    'Buyer Enquiries',
    'Produce Listings',
    'Contact Messages',
    'Live Catalog',
    'Blog Posts',
  ]);
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [leadCounts, setLeadCounts] = useState<LeadBadgeCounts>({
    catalog_enquiries_new: 0,
    buyer_enquiries_new: 0,
    produce_listings_new: 0,
    contact_messages_new: 0,
  });

  const refreshCounts = useCallback(() => {
    adminLeadsApi
      .getCounts()
      .then((c) => setLeadCounts(c))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [location.pathname, refreshCounts]);

  useEffect(() => {
    const handler = () => refreshCounts();
    window.addEventListener('dorreach:leads-updated', handler);
    return () => window.removeEventListener('dorreach:leads-updated', handler);
  }, [refreshCounts]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [sidebarOpen]);

  const adminNavItems = [
    { label: t('admin.nav.dashboard'), to: '/admin', icon: LayoutDashboard, end: true },
    { label: t('admin.nav.orders'), to: '/admin/orders', icon: ClipboardList },
    { label: t('admin.nav.products'), to: '/admin/products', icon: ShoppingBag },
    { label: t('admin.nav.stock'), to: '/admin/stock', icon: Boxes },
    { label: t('admin.nav.categories'), to: '/admin/categories', icon: FolderTree },
    { label: t('admin.nav.customers'), to: '/admin/customers', icon: Users },
    { label: t('admin.nav.languages'), to: '/admin/languages', icon: Languages },
    { label: t('admin.nav.settings'), to: '/admin/settings', icon: Settings },
  ];

  const leadNavItems = [
    {
      label: tr('Catalog Enquiries'),
      to: '/admin/leads/catalog-enquiries',
      icon: FileSpreadsheet,
      count: leadCounts.catalog_enquiries_new,
    },
    {
      label: tr('Buyer Enquiries'),
      to: '/admin/leads/buyer-enquiries',
      icon: MessageSquareQuote,
      count: leadCounts.buyer_enquiries_new,
    },
    {
      label: tr('Produce Listings'),
      to: '/admin/leads/produce-listings',
      icon: Sprout,
      count: leadCounts.produce_listings_new,
    },
    {
      label: tr('Contact Messages'),
      to: '/admin/leads/contact-messages',
      icon: Mail,
      count: leadCounts.contact_messages_new,
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-white/10">
        <Link to="/admin" onClick={() => setSidebarOpen(false)} className="inline-block">
          <DorReachLogo variant="dark" size="sm" showTagline />
        </Link>
        <div className="mt-2 inline-block px-2 py-0.5 rounded-full bg-[#D9B65D]/20 text-[#D9B65D] text-[10px] font-bold uppercase tracking-wider">
          {t('admin.workspace')}
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Admin Navigation">
        {adminNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#4D8B38] text-white shadow-xs'
                    : 'text-[#EAF3DF]/85 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-4 pb-1 px-3.5 text-[10px] font-bold uppercase tracking-widest text-[#D9B65D]/85">
          {tr('LEADS')}
        </div>
        {leadNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#4D8B38] text-white shadow-xs'
                    : 'text-[#EAF3DF]/85 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#D9B65D] text-[#123F27] text-[10px] font-bold shrink-0">
                  {item.count}
                </span>
              )}
            </NavLink>
          );
        })}

        <div className="pt-4 pb-1 px-3.5 text-[10px] font-bold uppercase tracking-widest text-[#D9B65D]/85">
          {tr('CONTENT')}
        </div>
        <NavLink
          to="/admin/content/live-catalog"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              isActive
                ? 'bg-[#4D8B38] text-white shadow-xs'
                : 'text-[#EAF3DF]/85 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <Warehouse className="w-4 h-4 shrink-0" />
          <span className="truncate">{tr('Live Catalog')}</span>
        </NavLink>
        <NavLink
          to="/admin/content/blog"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              isActive
                ? 'bg-[#4D8B38] text-white shadow-xs'
                : 'text-[#EAF3DF]/85 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate">{tr('Blog Posts')}</span>
        </NavLink>
      </nav>

      <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/10 space-y-2 shrink-0">
        <Link
          to="/"
          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#EAF3DF]/85 hover:bg-white/10 hover:text-white transition-colors"
        >
          <span>{t('admin.viewStorefront')}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('navbar.signOut')}</span>
        </button>
      </div>
    </div>
  );

  const totalNewLeads =
    leadCounts.catalog_enquiries_new +
    leadCounts.buyer_enquiries_new +
    leadCounts.produce_listings_new +
    leadCounts.contact_messages_new;

  return (
    <div className="min-h-screen bg-[#FAF8EF] text-[#202820] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#123F27] text-white shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lg:hidden fixed inset-0 z-[90] h-dvh bg-[#0B301D]/60 backdrop-blur-xs flex"
            onClick={() => setSidebarOpen(false)}
          >
            <aside
              className="w-72 max-w-[86vw] bg-[#123F27] text-white h-dvh shadow-2xl relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin menu"
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {navContent}
            </aside>
          </div>,
          document.body
        )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-md border-b border-[#123F27]/10 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-9 h-9 rounded-full bg-[#EAF3DF] text-[#123F27] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-serif-display text-base sm:text-lg font-bold text-[#123F27] truncate">
              {t('admin.storeAdmin')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs shrink-0">
            <LanguageSelector variant="admin" align="right" />
            <div className="hidden sm:block text-right">
              <div className="font-bold text-[#123F27]">{user?.name}</div>
              <div className="text-[11px] text-[#687269]">{user?.email || user?.phone}</div>
            </div>
            <Link
              to="/"
              aria-label={t('admin.storefront')}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#EAF3DF] text-[#123F27] font-bold hover:bg-[#123F27] hover:text-white transition-colors"
            >
              <span className="hidden sm:inline">{t('admin.storefront')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto min-w-0">
          <Outlet />
        </main>
      </div>

      <MobileBottomNav
        mode="admin"
        onOpenAdminMenu={() => setSidebarOpen(true)}
        adminLeadsCount={totalNewLeads}
      />
    </div>
  );
};
