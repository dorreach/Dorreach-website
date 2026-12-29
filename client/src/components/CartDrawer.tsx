import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  MessageCircle,
  AlertTriangle,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../features/auth/AuthContext';
import { useStoreSettings } from '../shared/settings/SettingsContext';
import { getCartWhatsAppUrl } from '../utils/whatsapp';
import { formatINR } from '../shared/utils/format';
import { useTranslatedList, useTranslation } from '../i18n';

export const CartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { settings } = useStoreSettings();
  const { t } = useTranslation();
  const {
    items,
    isOpen,
    isSyncing,
    hasUnavailableItems,
    warnings,
    cartError,
    totalItems,
    subtotal,
    closeCart,
    clearWarnings,
    clearError,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const tr = useTranslatedList([
    ...items.flatMap((it) => [it.name, it.category, it.packLabel, it.issue]),
    ...warnings,
    cartError,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeCart]);

  if (!isOpen || typeof document === 'undefined') return null;

  const whatsappOrderUrl = getCartWhatsAppUrl(items, subtotal, settings.whatsapp_number);

  const handleCheckout = () => {
    closeCart();
    if (!isAuthenticated) {
      navigate('/login?next=%2Fcheckout');
      return;
    }
    navigate('/checkout');
  };

  return createPortal(
    <div
      id="cart-drawer-backdrop"
      className="fixed inset-0 z-[90] h-dvh bg-[#0B301D]/55 backdrop-blur-xs flex justify-end"
      onClick={closeCart}
    >
      <aside
        id="cart-drawer-panel"
        aria-label="Shopping Cart"
        className="w-full max-w-[96vw] sm:max-w-md bg-[#FAF8EF] h-dvh shadow-2xl border-l border-[#123F27]/15 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white px-5 py-4 border-b border-[#123F27]/10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#123F27]" />
              <h2 className="font-serif-display text-lg font-bold text-[#123F27]">
                {t('cart.title', { count: totalItems })}
              </h2>
            </div>
            <p className="text-[11px] text-[#687269] mt-0.5">
              {isSyncing ? t('cart.syncing') : t('cart.subtitle')}
            </p>
          </div>
          <button
            type="button"
            id="close-cart-drawer-btn"
            onClick={closeCart}
            aria-label="Close cart drawer"
            className="w-9 h-9 rounded-full bg-[#EAF3DF]/80 hover:bg-[#EAF3DF] text-[#123F27] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {warnings.length > 0 && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <div className="flex items-center justify-between font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {t('cart.updatedOnSignIn')}
                </span>
                <button
                  type="button"
                  onClick={clearWarnings}
                  className="text-amber-700 underline text-[11px] cursor-pointer"
                >
                  {t('common.dismiss')}
                </button>
              </div>
              <ul className="list-disc pl-4 space-y-0.5">
                {warnings.map((w, idx) => (
                  <li key={idx}>{tr(w)}</li>
                ))}
              </ul>
            </div>
          )}

          {cartError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start justify-between gap-2">
              <span>{tr(cartError)}</span>
              <button
                type="button"
                onClick={clearError}
                className="font-bold underline shrink-0 cursor-pointer"
              >
                {t('common.ok')}
              </button>
            </div>
          )}

          {items.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 border border-[#123F27]/10 text-center space-y-4 mt-4">
              <div className="w-16 h-16 rounded-full bg-[#EAF3DF] text-[#123F27] flex items-center justify-center mx-auto">
                <ShoppingBag className="w-7 h-7 text-[#4D8B38]" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif-display text-xl font-bold text-[#123F27]">
                  {t('cart.emptyTitle')}
                </h3>
                <p className="text-xs text-[#687269] leading-relaxed max-w-xs mx-auto">
                  {t('cart.emptyDesc')}
                </p>
              </div>
              <div className="pt-2 flex flex-col gap-2">
                <Link
                  to="/products"
                  onClick={closeCart}
                  className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-full bg-[#123F27] text-white text-xs font-semibold hover:bg-[#0B301D] transition-colors"
                >
                  <span>{t('cart.shopProducts')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.itemKey}
                  className={`bg-white rounded-2xl p-3.5 border flex gap-3.5 shadow-2xs ${
                    item.available === false ? 'border-rose-300 bg-rose-50/40' : 'border-[#123F27]/10'
                  }`}
                >
                  <Link
                    to={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="w-20 h-20 rounded-xl overflow-hidden bg-[#FAF8EF] shrink-0"
                  >
                    {item.image && (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#4D8B38]">
                          {tr(item.category)}
                        </span>
                        <Link
                          to={`/products/${item.slug}`}
                          onClick={closeCart}
                          className="block text-sm font-bold text-[#123F27] truncate hover:underline"
                        >
                          {tr(item.name)}
                        </Link>
                        <div className="text-xs text-[#687269]">{tr(item.packLabel)}</div>
                        {item.issue && (
                          <div className="text-[11px] font-bold text-rose-700 mt-0.5">
                            {tr(item.issue)}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.itemKey)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1.5 text-[#687269] hover:text-rose-700 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center rounded-full border border-[#123F27]/15 bg-[#FAF8EF] p-0.5">
                        <button
                          type="button"
                          disabled={isSyncing}
                          onClick={() => updateQuantity(item.itemKey, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[#123F27] hover:bg-white transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-[#123F27]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={isSyncing || item.quantity >= 99}
                          onClick={() => updateQuantity(item.itemKey, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[#123F27] hover:bg-white transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right">
                        <div className="text-sm font-bold text-[#123F27]">
                          {formatINR(item.unitPrice * item.quantity)}
                        </div>
                        {item.quantity > 1 && (
                          <div className="text-[10px] text-[#687269]">
                            {formatINR(item.unitPrice)} {t('common.each')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="bg-white border-t border-[#123F27]/12 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5 shrink-0">
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[#687269]">
                <span>
                  {t('cart.subtotal', {
                    count: totalItems,
                    unit: totalItems === 1 ? t('cart.pack') : t('cart.packs'),
                  })}
                </span>
                <span className="font-semibold text-[#202820]">{formatINR(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[#687269]">
                <span>{t('cart.deliveryCharge')}</span>
                <span className="text-[#4D8B38] font-medium">{t('cart.confirmedByDorReach')}</span>
              </div>
              <div className="pt-2 border-t border-[#123F27]/10 flex items-center justify-between text-base font-bold text-[#123F27]">
                <span>{t('cart.estimatedTotal')}</span>
                <span>{formatINR(subtotal)}</span>
              </div>
            </div>

            <button
              type="button"
              id="cart-checkout-btn"
              disabled={isSyncing || hasUnavailableItems || totalItems === 0}
              onClick={handleCheckout}
              className="w-full py-3.5 rounded-full bg-[#123F27] hover:bg-[#0B301D] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold tracking-wide transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <span>
                {isAuthenticated ? t('cart.proceedCheckout') : t('cart.signInCheckout')}
              </span>
              <ArrowRight className="w-4 h-4 text-[#D9B65D]" />
            </button>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={clearCart}
                disabled={isSyncing}
                className="col-span-1 py-2.5 rounded-full border border-[#123F27]/20 text-xs font-semibold text-[#687269] hover:text-[#123F27] hover:bg-[#FAF8EF] transition-colors cursor-pointer"
              >
                {t('common.clear')}
              </button>
              <a
                id="cart-whatsapp-order-btn"
                href={whatsappOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 py-2.5 rounded-full bg-[#EAF3DF] hover:bg-[#1E8E4E] text-[#123F27] hover:text-white text-xs font-bold tracking-wide transition-colors flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{t('cart.whatsappOption')}</span>
              </a>
            </div>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
};
