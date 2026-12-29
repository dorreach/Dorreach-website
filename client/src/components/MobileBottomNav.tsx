import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  LayoutGrid,
  Search,
  ShoppingBag,
  User,
  LayoutDashboard,
  ClipboardList,
  Mail,
  Menu,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../features/auth/AuthContext';
import { useTranslatedList, useTranslation } from '../i18n';

interface MobileBottomNavProps {
  mode: 'public' | 'admin';
  onOpenSearch?: () => void;
  onOpenAdminMenu?: () => void;
  adminLeadsCount?: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  mode,
  onOpenSearch,
  onOpenAdminMenu,
  adminLeadsCount = 0,
}) => {
  const location = useLocation();
  const { totalItems, openCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const tr = useTranslatedList(['Home', 'Shop', 'Search', 'Cart', 'Account', 'Orders', 'Products', 'Leads', 'Menu']);

  const itemBase =
    'relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full transition-all min-w-0 cursor-pointer';

  const activePill = (active: boolean) =>
    active
      ? 'bg-[#EAF3DF] text-[#123F27] font-bold'
      : 'text-[#687269] hover:text-[#123F27] font-medium';

  if (mode === 'admin') {
    const isDash = location.pathname === '/admin';
    const isOrders = location.pathname.startsWith('/admin/orders');
    const isProducts =
      location.pathname.startsWith('/admin/products') ||
      location.pathname.startsWith('/admin/stock') ||
      location.pathname.startsWith('/admin/categories');
    const isLeads = location.pathname.startsWith('/admin/leads');

    return (
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-2.5 sm:px-4 mobile-dock-safe pointer-events-none">
        <nav
          aria-label="Admin Mobile Navigation"
          className="pointer-events-auto max-w-md mx-auto bg-[#FAF8EF]/95 backdrop-blur-md border border-[#123F27]/14 shadow-[0_10px_30px_rgba(18,63,39,0.18)] rounded-full px-1.5 py-1.5 grid grid-cols-5 items-center gap-0.5"
        >
          <Link to="/admin" className={`${itemBase} ${activePill(isDash)}`}>
            {isDash && (
              <span className="absolute top-0.5 w-6 h-[2.5px] rounded-full bg-[#D9B65D]" />
            )}
            <LayoutDashboard className="w-[18px] h-[18px] shrink-0" />
            <span className="text-[10px] leading-tight truncate max-w-full">{tr('Home')}</span>
          </Link>

          <Link to="/admin/orders" className={`${itemBase} ${activePill(isOrders)}`}>
            {isOrders && (
              <span className="absolute top-0.5 w-6 h-[2.5px] rounded-full bg-[#D9B65D]" />
            )}
            <ClipboardList className="w-[18px] h-[18px] shrink-0" />
            <span className="text-[10px] leading-tight truncate max-w-full">{tr('Orders')}</span>
          </Link>

          <Link to="/admin/products" className={`${itemBase} ${activePill(isProducts)}`}>
            {isProducts && (
              <span className="absolute top-0.5 w-6 h-[2.5px] rounded-full bg-[#D9B65D]" />
            )}
            <ShoppingBag className="w-[18px] h-[18px] shrink-0" />
            <span className="text-[10px] leading-tight truncate max-w-full">{tr('Products')}</span>
          </Link>

          <Link
            to="/admin/leads/catalog-enquiries"
            className={`${itemBase} ${activePill(isLeads)}`}
          >
            {isLeads && (
              <span className="absolute top-0.5 w-6 h-[2.5px] rounded-full bg-[#D9B65D]" />
            )}
            <span className="relative">
              <Mail className="w-[18px] h-[18px] shrink-0" />
              {adminLeadsCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#123F27] text-[#D9B65D] text-[9px] font-bold flex items-center justify-center">
                  {adminLeadsCount > 99 ? '99+' : adminLeadsCount}
                </span>
              )}
            </span>
            <span className="text-[10px] leading-tight truncate max-w-full">{tr('Leads')}</span>
          </Link>

          <button
            type="button"
            onClick={onOpenAdminMenu}
            className={`${itemBase} ${activePill(false)}`}
            aria-label="Open admin menu"
          >
            <Menu className="w-[18px] h-[18px] shrink-0" />
            <span className="text-[10px] leading-tight truncate max-w-full">{tr('Menu')}</span>
          </button>
        </nav>
      </div>
    );
  }

  const isHome = location.pathname === '/' || location.pathname === '/home';
  const isProducts = location.pathname.startsWith('/products');
  const isAccount =
    location.pathname.startsWith('/account') ||
    location.pathname === '/login' ||
    location.pathname === '/register';

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-2.5 sm:px-4 mobile-dock-safe pointer-events-none">
      <nav
        aria-label="Mobile Bottom Navigation"
        className="pointer-events-auto max-w-md mx-auto bg-[#FAF8EF]/95 backdrop-blur-md border border-[#123F27]/14 shadow-[0_10px_30px_rgba(18,63,39,0.18)] rounded-full px-1.5 py-1.5 grid grid-cols-5 items-center gap-0.5"
      >
        <Link to="/" className={`${itemBase} ${activePill(isHome)}`}>
          {isHome && (
            <span className="absolute top-0.5 w-6 h-[2.5px] rounded-full bg-[#D9B65D]" />
          )}
          <Home className="w-[18px] h-[18px] shrink-0" />
          <span className="text-[10px] leading-tight truncate max-w-full">
            {t('navbar.home')}
          </span>
        </Link>

        <Link to="/products" className={`${itemBase} ${activePill(isProducts)}`}>
          {isProducts && (
            <span className="absolute top-0.5 w-6 h-[2.5px] rounded-full bg-[#D9B65D]" />
          )}
          <LayoutGrid className="w-[18px] h-[18px] shrink-0" />
          <span className="text-[10px] leading-tight truncate max-w-full">{tr('Shop')}</span>
        </Link>

        <button
          type="button"
          onClick={onOpenSearch}
          className={`${itemBase} ${activePill(false)}`}
          aria-label={t('navbar.searchSite')}
        >
          <Search className="w-[18px] h-[18px] shrink-0" />
          <span className="text-[10px] leading-tight truncate max-w-full">{tr('Search')}</span>
        </button>

        <button
          type="button"
          onClick={openCart}
          className={`${itemBase} ${activePill(false)}`}
          aria-label={`Cart (${totalItems})`}
        >
          <span className="relative">
            <ShoppingBag className="w-[18px] h-[18px] shrink-0" />
            {totalItems > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#4D8B38] text-white text-[9px] font-bold flex items-center justify-center">
                {totalItems > 99 ? '99+' : totalItems}
              </span>
            )}
          </span>
          <span className="text-[10px] leading-tight truncate max-w-full">{tr('Cart')}</span>
        </button>

        <Link
          to={isAuthenticated ? '/account/orders' : '/login'}
          className={`${itemBase} ${activePill(isAccount)}`}
        >
          {isAccount && (
            <span className="absolute top-0.5 w-6 h-[2.5px] rounded-full bg-[#D9B65D]" />
          )}
          <User className="w-[18px] h-[18px] shrink-0" />
          <span className="text-[10px] leading-tight truncate max-w-full">{tr('Account')}</span>
        </Link>
      </nav>
    </div>
  );
};
