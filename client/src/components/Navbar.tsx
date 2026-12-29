import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  ShoppingBag,
  ChevronDown,
  Menu,
  X,
  Sprout,
  ClipboardList,
  Truck,
  Sparkles,
  ArrowRight,
  User,
  ShieldCheck,
  LogOut,
  Leaf,
} from 'lucide-react';
import { DorReachLogo } from './DorReachLogo';
import { useCart } from '../context/CartContext';
import { useAuth } from '../features/auth/AuthContext';
import { catalogApi } from '../features/catalog/api';
import type { Category } from '../features/catalog/types';
import { LanguageSelector, useTranslatedList, useTranslation } from '../i18n';

interface NavbarProps {
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSearch }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'services' | 'products' | 'account' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<'services' | 'products' | null>('services');
  const [categories, setCategories] = useState<Category[]>([]);
  const navRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const { totalItems, openCart } = useCart();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    let active = true;
    catalogApi
      .getCategories()
      .then((rows) => {
        if (active) setCategories(rows);
      })
      .catch(() => {
        // Fallback links still remain accessible in menu
      });
    return () => {
      active = false;
    };
  }, []);

  const tr = useTranslatedList([
    'All Products',
    'Direct from Farms • Pure Natural Foods & Wholesale Supply',
    'Live Catalog',
    ...categories.map((c) => c.name),
  ]);

  const serviceDropdownItems = [
    {
      label: t('navbar.services.liveCatalog'),
      description: t('navbar.services.liveCatalogDesc'),
      to: '/services/live-catalog',
      icon: Sprout,
    },
    {
      label: t('navbar.services.listProduce'),
      description: t('navbar.services.listProduceDesc'),
      to: '/services/list-your-produce',
      icon: ClipboardList,
    },
    {
      label: t('navbar.services.buyerInquiry'),
      description: t('navbar.services.buyerInquiryDesc'),
      to: '/services/buyer-inquiry',
      icon: Truck,
    },
  ];

  const productDropdownItems = [
    { label: t('navbar.productItems.honey'), to: '/products/honey', tag: t('navbar.productItems.honeyTag') },
    { label: t('navbar.productItems.ghee'), to: '/products/ghee', tag: t('navbar.productItems.gheeTag') },
    { label: t('navbar.productItems.redChilli'), to: '/products/red-chilli', tag: t('navbar.productItems.redChilliTag') },
    { label: t('navbar.productItems.naturalOils'), to: '/products/natural-oils', tag: t('navbar.productItems.naturalOilsTag') },
    { label: t('navbar.productItems.turmeric'), to: '/products/turmeric', tag: t('navbar.productItems.turmericTag') },
    { label: t('navbar.productItems.spices'), to: '/products/spices', tag: t('navbar.productItems.spicesTag') },
  ];

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setOpenDropdown(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const isHomeActive = location.pathname === '/' || location.pathname === '/home';
  const isServicesActive = location.pathname.startsWith('/services') || location.pathname === '/what-we-do';
  const isAboutActive = location.pathname === '/about-us' || location.pathname === '/about';
  const isProductsActive = location.pathname.startsWith('/products');
  const isBlogActive = location.pathname.startsWith('/blog');
  const isContactActive = location.pathname === '/contact';

  const navLinkClass = (active: boolean) =>
    `relative px-2 xl:px-2.5 py-2 text-[12.5px] xl:text-[13px] font-medium transition-colors rounded-lg whitespace-nowrap ${
      active
        ? 'text-[#123F27] font-semibold'
        : 'text-[#202820]/85 hover:text-[#123F27] hover:bg-[#EAF3DF]/60'
    }`;

  return (
    <>
      {/* Mobile Announcement Strip scrolls away above the sticky header to maximize viewport space */}
      <div className="lg:hidden bg-[#123F27] text-[#FAF8EF] px-3 py-1.5 flex items-center justify-center gap-1.5 text-[11px] font-medium">
        <Leaf className="w-3 h-3 text-[#D9B65D] shrink-0" />
        <span className="truncate">{tr('Direct from Farms • Pure Natural Foods & Wholesale Supply')}</span>
      </div>

      <header
        ref={navRef}
        id="main-header"
        className={`sticky top-0 z-40 w-full transition-all duration-300 border-b ${
          isScrolled
            ? 'bg-[#FAF8EF]/95 backdrop-blur-md border-[#123F27]/12 shadow-sm'
            : 'bg-[#FAF8EF] border-[#123F27]/10'
        }`}
      >
        {/* MOBILE / TABLET APP-LIKE HEADER (< lg) */}
        <div className="lg:hidden">
          {/* Row 1: Hamburger + Compact Logo + Language + Cart */}
          <div className="h-[52px] px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              id="mobile-menu-toggle-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#123F27] hover:bg-[#EAF3DF] transition-colors shrink-0 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link
              to="/"
              className="group focus:outline-none min-w-0"
              aria-label="DorReach Home"
            >
              <DorReachLogo variant="light" size="xs" showTagline />
            </Link>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <LanguageSelector variant="navbar" align="right" />
            <button
              type="button"
              onClick={openCart}
              aria-label={`Open DorReach retail cart (${totalItems} items)`}
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#123F27] hover:bg-[#EAF3DF] transition-colors cursor-pointer shrink-0"
            >
              <ShoppingBag className="w-[21px] h-[21px]" />
              <span
                className={`absolute top-0.5 right-0 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                  totalItems > 0 ? 'bg-[#4D8B38] text-white' : 'bg-[#123F27] text-white'
                }`}
              >
                {totalItems}
              </span>
            </button>
          </div>
        </div>

        {/* Row 2: Full-width Pill Search Bar with Forest-Green Button */}
        <div className="px-3 pb-2">
          <button
            type="button"
            id="mobile-navbar-search-btn"
            onClick={onOpenSearch}
            className="w-full h-9 rounded-full bg-white border border-[#123F27]/15 shadow-2xs flex items-stretch overflow-hidden text-left cursor-pointer"
            aria-label={t('navbar.searchSite')}
          >
            <span className="flex-1 min-w-0 px-3.5 flex items-center text-[12.5px] text-[#687269] truncate">
              {t('products.searchPlaceholder')}
            </span>
            <span className="w-11 bg-[#123F27] text-white flex items-center justify-center shrink-0">
              <Search className="w-4 h-4" />
            </span>
          </button>
        </div>

        {/* Row 3: Horizontally Scrollable Category Chips */}
        <div className="px-3 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#123F27] text-white text-[11.5px] font-semibold whitespace-nowrap shrink-0 shadow-2xs"
          >
            <Menu className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('All Products')}</span>
          </Link>

          {categories.map((cat) => {
            const active = location.pathname === `/products/${cat.slug}`;
            return (
              <Link
                key={cat.id}
                to={`/products/${cat.slug}`}
                className={`px-3 py-1 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-[#EAF3DF] text-[#123F27] border-[#4D8B38]'
                    : 'bg-white text-[#202820] border-[#123F27]/12 hover:bg-[#EAF3DF]/60'
                }`}
              >
                {tr(cat.name)}
              </Link>
            );
          })}

          <Link
            to="/services/live-catalog"
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
              location.pathname === '/services/live-catalog'
                ? 'bg-[#EAF3DF] text-[#123F27] border-[#4D8B38]'
                : 'bg-white text-[#123F27] border-[#4D8B38]/30 hover:bg-[#EAF3DF]/60'
            }`}
          >
            <Sprout className="w-3.5 h-3.5 text-[#4D8B38] shrink-0" />
            <span>{tr('Live Catalog')}</span>
          </Link>
        </div>
      </div>

      {/* DESKTOP / LAPTOP HEADER (lg+) — Existing layout preserved */}
      <div className="hidden lg:block max-w-[1440px] mx-auto px-5 lg:px-6">
        <div className="flex items-center justify-between h-[72px] gap-2 xl:gap-3">
          {/* Left: Brand Logo & Tagline */}
          <Link
            to="/"
            id="brand-logo-btn"
            className="group focus:outline-none shrink-0"
            aria-label="DorReach Home"
          >
            <DorReachLogo variant="light" size="md" showTagline />
          </Link>

          {/* Center: Desktop Navigation */}
          <nav className="flex items-center gap-0.5 xl:gap-1 min-w-0" aria-label="Main Navigation">
            <Link to="/" id="nav-link-home" className={navLinkClass(isHomeActive)}>
              {t('navbar.home')}
              {isHomeActive && (
                <span className="absolute bottom-0.5 left-3 right-3 h-0.5 bg-[#123F27] rounded-full" />
              )}
            </Link>

            {/* Our Services Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('services')}
              onMouseLeave={() => setOpenDropdown((cur) => (cur === 'services' ? null : cur))}
            >
              <button
                type="button"
                id="nav-services-dropdown-btn"
                onClick={() => setOpenDropdown((cur) => (cur === 'services' ? null : 'services'))}
                className={`inline-flex items-center gap-1 ${navLinkClass(isServicesActive)}`}
                aria-expanded={openDropdown === 'services'}
                aria-haspopup="true"
              >
                <span>{t('navbar.ourServices')}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    openDropdown === 'services' ? 'rotate-180 text-[#123F27]' : 'text-[#687269]'
                  }`}
                />
                {isServicesActive && (
                  <span className="absolute bottom-0.5 left-3 right-3 h-0.5 bg-[#123F27] rounded-full" />
                )}
              </button>

              {openDropdown === 'services' && (
                <div className="absolute left-0 top-full pt-2 w-72 z-50">
                  <div className="bg-white rounded-2xl shadow-xl border border-[#123F27]/12 p-2 space-y-1">
                    {serviceDropdownItems.map((item) => {
                      const Icon = item.icon;
                      const active = location.pathname === item.to;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setOpenDropdown(null)}
                          className={`flex items-start gap-3 p-3 rounded-xl transition-colors ${
                            active ? 'bg-[#EAF3DF] text-[#123F27]' : 'hover:bg-[#FAF8EF]'
                          }`}
                        >
                          <span className="w-9 h-9 rounded-full bg-[#EAF3DF] text-[#123F27] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="flex flex-col">
                            <span className="text-sm font-semibold text-[#123F27]">{item.label}</span>
                            <span className="text-xs text-[#687269]">{item.description}</span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link to="/about-us" id="nav-link-about" className={navLinkClass(isAboutActive)}>
              {t('navbar.aboutUs')}
              {isAboutActive && (
                <span className="absolute bottom-0.5 left-3 right-3 h-0.5 bg-[#123F27] rounded-full" />
              )}
            </Link>

            {/* Products Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('products')}
              onMouseLeave={() => setOpenDropdown((cur) => (cur === 'products' ? null : cur))}
            >
              <button
                type="button"
                id="nav-products-dropdown-btn"
                onClick={() => setOpenDropdown((cur) => (cur === 'products' ? null : 'products'))}
                className={`inline-flex items-center gap-1 ${navLinkClass(isProductsActive)}`}
                aria-expanded={openDropdown === 'products'}
                aria-haspopup="true"
              >
                <span>{t('navbar.products')}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    openDropdown === 'products' ? 'rotate-180 text-[#123F27]' : 'text-[#687269]'
                  }`}
                />
                {isProductsActive && (
                  <span className="absolute bottom-0.5 left-3 right-3 h-0.5 bg-[#123F27] rounded-full" />
                )}
              </button>

              {openDropdown === 'products' && (
                <div className="absolute left-0 top-full pt-2 w-64 z-50">
                  <div className="bg-white rounded-2xl shadow-xl border border-[#123F27]/12 p-2">
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#687269] flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-[#4D8B38]" />
                      <span>{t('navbar.collectionHeader')}</span>
                    </div>
                    <div className="space-y-0.5 mt-1">
                      {productDropdownItems.map((item) => {
                        const active = location.pathname === item.to;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => setOpenDropdown(null)}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                              active
                                ? 'bg-[#EAF3DF] text-[#123F27] font-semibold'
                                : 'text-[#202820] hover:bg-[#FAF8EF]'
                            }`}
                          >
                            <span>{item.label}</span>
                            <span className="text-[11px] text-[#687269]">{item.tag}</span>
                          </Link>
                        );
                      })}
                    </div>
                    <div className="border-t border-[#123F27]/10 mt-2 pt-2">
                      <Link
                        to="/products"
                        onClick={() => setOpenDropdown(null)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-[#123F27] bg-[#EAF3DF]/70 hover:bg-[#EAF3DF] transition-colors"
                      >
                        <span>{t('navbar.viewAllProducts')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link to="/blog" id="nav-link-blog" className={navLinkClass(isBlogActive)}>
              {t('navbar.blog')}
              {isBlogActive && (
                <span className="absolute bottom-0.5 left-3 right-3 h-0.5 bg-[#123F27] rounded-full" />
              )}
            </Link>

            <Link to="/contact" id="nav-link-contact" className={navLinkClass(isContactActive)}>
              {t('navbar.contact')}
              {isContactActive && (
                <span className="absolute bottom-0.5 left-3 right-3 h-0.5 bg-[#123F27] rounded-full" />
              )}
            </Link>
          </nav>

          {/* Right: Search, Language, Account & Cart */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              id="navbar-search-btn"
              onClick={onOpenSearch}
              aria-label={t('navbar.searchSite')}
              className="inline-flex items-center justify-center 2xl:justify-between gap-2 w-9 h-9 2xl:w-40 2xl:h-auto 2xl:px-3 2xl:py-2 rounded-full bg-white border border-[#123F27]/15 text-xs text-[#687269] hover:border-[#4D8B38] hover:text-[#123F27] transition-all shadow-2xs cursor-pointer shrink-0"
            >
              <span className="hidden 2xl:inline truncate">{t('navbar.searchProducts')}</span>
              <Search className="w-4 h-4 text-[#123F27] shrink-0" />
            </button>

            <div className="shrink-0">
              <LanguageSelector variant="navbar" align="right" />
            </div>

            {isAuthenticated ? (
              <div
                className="relative"
                onMouseEnter={() => setOpenDropdown('account')}
                onMouseLeave={() => setOpenDropdown((cur) => (cur === 'account' ? null : cur))}
              >
                <button
                  type="button"
                  id="navbar-account-btn"
                  onClick={() => setOpenDropdown((cur) => (cur === 'account' ? null : 'account'))}
                  aria-expanded={openDropdown === 'account'}
                  aria-label="Account menu"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-white border border-[#123F27]/15 text-xs font-bold text-[#123F27] hover:bg-[#EAF3DF] hover:border-[#4D8B38] transition-all shadow-2xs cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#4D8B38]" />
                  <span className="hidden xl:inline max-w-[90px] truncate">
                    {user?.name.split(' ')[0]}
                  </span>
                </button>

                {openDropdown === 'account' && (
                  <div className="absolute right-0 top-full pt-2 w-52 z-50">
                    <div className="bg-white rounded-2xl shadow-xl border border-[#123F27]/12 p-2 space-y-0.5">
                      <div className="px-3 py-2 border-b border-[#123F27]/8 mb-1">
                        <div className="text-xs font-bold text-[#123F27] truncate">{user?.name}</div>
                        <div className="text-[11px] text-[#687269] truncate">
                          {user?.email || user?.phone}
                        </div>
                      </div>
                      <Link
                        to="/account"
                        onClick={() => setOpenDropdown(null)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#202820] hover:bg-[#EAF3DF] hover:text-[#123F27]"
                      >
                        <User className="w-3.5 h-3.5 text-[#4D8B38]" />
                        <span>{t('navbar.myAccount')}</span>
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setOpenDropdown(null)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#123F27] bg-[#EAF3DF]/60 hover:bg-[#EAF3DF]"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-[#4D8B38]" />
                          <span>{t('navbar.adminPanel')}</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setOpenDropdown(null);
                          void logout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{t('navbar.signOut')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                id="navbar-login-btn"
                aria-label={t('navbar.signIn')}
                className="inline-flex items-center gap-1.5 h-9 px-2.5 xl:px-3 rounded-full bg-white border border-[#123F27]/15 text-xs font-bold text-[#123F27] hover:bg-[#EAF3DF] hover:border-[#4D8B38] transition-all shadow-2xs whitespace-nowrap shrink-0"
              >
                <User className="w-4 h-4 text-[#4D8B38] shrink-0" />
                <span className="hidden xl:inline max-w-[78px] truncate">{t('navbar.signIn')}</span>
              </Link>
            )}

            <button
              type="button"
              id="navbar-cart-btn"
              onClick={openCart}
              aria-label={`Open DorReach retail cart (${totalItems} items)`}
              className="relative w-9 h-9 rounded-full bg-white border border-[#123F27]/15 flex items-center justify-center text-[#123F27] hover:bg-[#EAF3DF] hover:border-[#4D8B38] transition-all shadow-2xs cursor-pointer shrink-0"
            >
              <ShoppingCart className="w-[18px] h-[18px]" />
              <span
                className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                  totalItems > 0 ? 'bg-[#4D8B38] text-white' : 'bg-[#123F27] text-white'
                }`}
              >
                {totalItems}
              </span>
            </button>
          </div>
        </div>
      </div>

      </header>

      {/* Mobile Full-Height App Slide-Out Navigation Drawer (portaled to body so backdrop-filter on sticky header never clips it) */}
      {mobileMenuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lg:hidden fixed inset-0 z-[90] h-dvh bg-[#0B301D]/55 backdrop-blur-xs flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <aside
              className="w-[86vw] max-w-[320px] bg-[#FAF8EF] h-dvh shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-4 bg-white border-b border-[#123F27]/10 flex items-center justify-between gap-2 shrink-0">
                <Link to="/" onClick={() => setMobileMenuOpen(false)}>
                  <DorReachLogo variant="light" size="sm" showTagline />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-8 h-8 rounded-full bg-[#EAF3DF] text-[#123F27] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5">
                <LanguageSelector variant="mobile" />

                <div className="space-y-1">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-sm font-semibold ${
                      isHomeActive ? 'bg-[#123F27] text-white' : 'text-[#202820] hover:bg-[#EAF3DF]'
                    }`}
                  >
                    {t('navbar.home')}
                  </Link>

                  <div className="rounded-xl border border-[#123F27]/12 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setMobileAccordion((cur) => (cur === 'services' ? null : 'services'))
                      }
                      className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-[#123F27]"
                    >
                      <span>{t('navbar.ourServices')}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          mobileAccordion === 'services' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {mobileAccordion === 'services' && (
                      <div className="px-3 pb-3 space-y-1 border-t border-[#123F27]/8 pt-2">
                        {serviceDropdownItems.map((item) => (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-2 rounded-lg text-sm text-[#202820] hover:bg-[#EAF3DF]"
                          >
                            <div className="font-medium text-[#123F27]">{item.label}</div>
                            <div className="text-xs text-[#687269]">{item.description}</div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    to="/about-us"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-sm font-semibold ${
                      isAboutActive ? 'bg-[#123F27] text-white' : 'text-[#202820] hover:bg-[#EAF3DF]'
                    }`}
                  >
                    {t('navbar.aboutUs')}
                  </Link>

                  <div className="rounded-xl border border-[#123F27]/12 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setMobileAccordion((cur) => (cur === 'products' ? null : 'products'))
                      }
                      className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-[#123F27]"
                    >
                      <span>{t('navbar.products')}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          mobileAccordion === 'products' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {mobileAccordion === 'products' && (
                      <div className="px-3 pb-3 pt-2 border-t border-[#123F27]/8 grid grid-cols-2 gap-1.5">
                        {productDropdownItems.map((item) => (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => setMobileMenuOpen(false)}
                            className="px-3 py-2 rounded-lg text-xs font-medium text-[#202820] bg-[#FAF8EF] hover:bg-[#EAF3DF]"
                          >
                            {item.label}
                          </Link>
                        ))}
                        <Link
                          to="/products"
                          onClick={() => setMobileMenuOpen(false)}
                          className="col-span-2 px-3 py-2.5 rounded-lg text-xs font-bold text-center text-white bg-[#123F27]"
                        >
                          {t('navbar.viewAllProducts')}
                        </Link>
                      </div>
                    )}
                  </div>

                  <Link
                    to="/quality-promise"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-3 rounded-xl text-sm font-semibold text-[#202820] hover:bg-[#EAF3DF]"
                  >
                    {t('navbar.qualityPromise')}
                  </Link>

                  <Link
                    to="/blog"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-sm font-semibold ${
                      isBlogActive ? 'bg-[#123F27] text-white' : 'text-[#202820] hover:bg-[#EAF3DF]'
                    }`}
                  >
                    {t('navbar.blog')}
                  </Link>

                  <Link
                    to="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-sm font-semibold ${
                      isContactActive ? 'bg-[#123F27] text-white' : 'text-[#202820] hover:bg-[#EAF3DF]'
                    }`}
                  >
                    {t('navbar.contact')}
                  </Link>

                  {isAuthenticated ? (
                    <>
                      <Link
                        to="/account"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-4 py-3 rounded-xl text-sm font-semibold text-[#123F27] bg-[#EAF3DF]/70"
                      >
                        {t('navbar.myAccount')} ({user?.name.split(' ')[0]})
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setMobileMenuOpen(false)}
                          className="block px-4 py-3 rounded-xl text-sm font-semibold text-[#123F27] bg-[#D9B65D]/25"
                        >
                          {t('navbar.adminPanel')}
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          void logout();
                        }}
                        className="w-full text-left px-4 py-3 rounded-xl text-sm font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        {t('navbar.signOut')}
                      </button>
                    </>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-4 py-3 rounded-xl text-sm font-semibold text-[#123F27] bg-[#EAF3DF]/70"
                    >
                      {t('navbar.signInRegister')}
                    </Link>
                  )}
                </div>
              </div>

              <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white border-t border-[#123F27]/10 grid grid-cols-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSearch();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
                >
                  <Search className="w-4 h-4" />
                  <span>{t('navbar.searchSite')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCart();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#4D8B38] text-xs font-semibold text-white"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{t('navbar.cart')} ({totalItems})</span>
                </button>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </>
  );
};
