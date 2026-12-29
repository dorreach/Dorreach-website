import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CartItem } from '../../types/frontend';
import { resolveMediaUrl } from '../../shared/api/http';
import { ApiClientError } from '../../shared/types/api';
import { useAuth } from '../auth/AuthContext';
import { cartApi } from './api';
import type { ServerCart } from './types';

const CART_STORAGE_KEY = 'dorreach_retail_cart_v1';

export interface CartProductInput {
  id: string;
  slug: string;
  name: string;
  category: string;
  image: string;
  sku?: string;
  packSize?: string;
  maxStock?: number;
}

export interface HydratedCartItem extends CartItem {
  available?: boolean;
  issue?: string | null;
}

interface CartContextValue {
  items: HydratedCartItem[];
  isOpen: boolean;
  isSyncing: boolean;
  hasUnavailableItems: boolean;
  warnings: string[];
  cartError: string | null;
  totalItems: number;
  subtotal: number;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  clearWarnings: () => void;
  clearError: () => void;
  refreshCart: () => Promise<void>;
  addToCart: (product: CartProductInput, packLabel: string, unitPrice: number, quantity?: number) => void;
  removeFromCart: (itemKey: string) => void;
  updateQuantity: (itemKey: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readGuestStorage(): HydratedCartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore malformed local storage
  }
  return [];
}

function writeGuestStorage(items: HydratedCartItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

function mapServerCart(server: ServerCart): HydratedCartItem[] {
  return server.items.map((item) => ({
    itemKey: `${item.product_id}__${item.sku}`,
    productId: item.product_id,
    slug: item.slug,
    name: item.name,
    category: item.category_name,
    sku: item.sku,
    packSize: item.pack_size,
    packLabel: item.pack_label,
    unitPrice: item.unit_price,
    quantity: item.quantity,
    image: resolveMediaUrl(item.image),
    available: item.available,
    issue: item.issue,
  }));
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [items, setItems] = useState<HydratedCartItem[]>(() => readGuestStorage());
  const [serverTotals, setServerTotals] = useState<{ totalItems: number; subtotal: number; hasUnavailable: boolean } | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [cartError, setCartError] = useState<string | null>(null);
  const prevUserIdRef = useRef<string | null>(null);

  const applyServerCart = useCallback((server: ServerCart) => {
    setItems(mapServerCart(server));
    setServerTotals({
      totalItems: server.total_items,
      subtotal: server.subtotal,
      hasUnavailable: server.has_unavailable_items,
    });
  }, []);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsSyncing(true);
    try {
      const server = await cartApi.getCart();
      applyServerCart(server);
    } catch (err) {
      setCartError(err instanceof ApiClientError ? err.message : 'Unable to sync cart.');
    } finally {
      setIsSyncing(false);
    }
  }, [isAuthenticated, applyServerCart]);

  // Persist guest cart only when logged out
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      writeGuestStorage(items);
    }
  }, [items, isAuthenticated, authLoading]);

  // Sync/merge cart when auth transitions (guest -> logged in, or logout)
  useEffect(() => {
    if (authLoading) return;
    const currentUserId = user?.id ?? null;

    if (currentUserId && prevUserIdRef.current !== currentUserId) {
      prevUserIdRef.current = currentUserId;
      const guestItems = readGuestStorage().filter((i) => i.productId && i.sku);
      setIsSyncing(true);
      setCartError(null);

      const syncTask =
        guestItems.length > 0
          ? cartApi
              .mergeGuestCart(
                guestItems.map((i) => ({
                  product_id: i.productId,
                  sku: i.sku!,
                  quantity: Math.max(1, i.quantity),
                }))
              )
              .then((res) => {
                applyServerCart(res.cart);
                writeGuestStorage([]);
                if (res.warnings.length > 0) {
                  setWarnings(res.warnings);
                  setIsOpen(true);
                }
              })
          : cartApi.getCart().then((server) => {
              applyServerCart(server);
            });

      syncTask
        .catch((err) => {
          setCartError(err instanceof ApiClientError ? err.message : 'Unable to sync your cart.');
        })
        .finally(() => {
          setIsSyncing(false);
        });
    } else if (!currentUserId && prevUserIdRef.current !== null) {
      // User just signed out -> reset to clean empty guest cart
      prevUserIdRef.current = null;
      setItems([]);
      setServerTotals(null);
      setWarnings([]);
      setCartError(null);
      writeGuestStorage([]);
    }
  }, [authLoading, user?.id, applyServerCart]);

    const addToCart = useCallback(
    (product: CartProductInput, packLabel: string, unitPrice: number, quantity = 1) => {
      setCartError(null);
      const itemKey = product.sku ? `${product.id}__${product.sku}` : `${product.id}__${packLabel}`;

      if (isAuthenticated && product.sku) {
        setIsOpen(true);
        setIsSyncing(true);
        cartApi
          .addItem({ product_id: product.id, sku: product.sku, quantity: Math.max(1, quantity) })
          .then((server) => applyServerCart(server))
          .catch((err) => {
            setCartError(err instanceof ApiClientError ? err.message : 'Could not add item to cart.');
          })
          .finally(() => setIsSyncing(false));
        return;
      }

      setItems((prev) => {
        const existing = prev.find((item) => item.itemKey === itemKey);
        if (existing) {
          return prev.map((item) =>
            item.itemKey === itemKey
              ? {
                  ...item,
                  unitPrice,
                  quantity: Math.min(99, item.quantity + Math.max(1, quantity)),
                }
              : item
          );
        }
        return [
          ...prev,
          {
            itemKey,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            category: product.category,
            sku: product.sku,
            packSize: product.packSize,
            packLabel,
            unitPrice,
            quantity: Math.min(99, Math.max(1, quantity)),
            image: resolveMediaUrl(product.image),
            available: true,
            issue: null,
          },
        ];
      });
      setIsOpen(true);
    },
    [isAuthenticated, applyServerCart]
  );

  const removeFromCart = useCallback(
    (itemKey: string) => {
      setCartError(null);
      if (isAuthenticated) {
        const target = items.find((i) => i.itemKey === itemKey);
        if (target?.sku) {
          setIsSyncing(true);
          cartApi
            .removeItem(target.sku)
            .then((server) => applyServerCart(server))
            .catch((err) => {
              setCartError(err instanceof ApiClientError ? err.message : 'Failed to remove item.');
            })
            .finally(() => setIsSyncing(false));
          return;
        }
      }
      setItems((prev) => prev.filter((item) => item.itemKey !== itemKey));
    },
    [isAuthenticated, items, applyServerCart]
  );

  const updateQuantity = useCallback(
    (itemKey: string, quantity: number) => {
      setCartError(null);
      if (isAuthenticated) {
        const target = items.find((i) => i.itemKey === itemKey);
        if (target?.sku) {
          setIsSyncing(true);
          cartApi
            .updateItem(target.sku, Math.max(0, quantity))
            .then((server) => applyServerCart(server))
            .catch((err) => {
              setCartError(err instanceof ApiClientError ? err.message : 'Failed to update quantity.');
            })
            .finally(() => setIsSyncing(false));
          return;
        }
      }
      if (quantity <= 0) {
        setItems((prev) => prev.filter((item) => item.itemKey !== itemKey));
        return;
      }
      setItems((prev) =>
        prev.map((item) => {
          if (item.itemKey !== itemKey) return item;
          const cap = typeof item.maxStock === 'number' ? Math.max(1, item.maxStock) : 99;
          return { ...item, quantity: Math.min(cap, quantity) };
        })
      );
    },
    [isAuthenticated, items, applyServerCart]
  );

  const clearCart = useCallback(() => {
    setCartError(null);
    if (isAuthenticated) {
      setIsSyncing(true);
      cartApi
        .clearCart()
        .then((server) => applyServerCart(server))
        .catch((err) => {
          setCartError(err instanceof ApiClientError ? err.message : 'Failed to clear cart.');
        })
        .finally(() => setIsSyncing(false));
      return;
    }
    setItems([]);
    writeGuestStorage([]);
  }, [isAuthenticated, applyServerCart]);

  const totalItems = useMemo(() => {
    if (isAuthenticated && serverTotals) return serverTotals.totalItems;
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [isAuthenticated, serverTotals, items]);

  const subtotal = useMemo(() => {
    if (isAuthenticated && serverTotals) return serverTotals.subtotal;
    return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  }, [isAuthenticated, serverTotals, items]);

  const hasUnavailableItems = isAuthenticated && serverTotals ? serverTotals.hasUnavailable : false;

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isOpen,
      isSyncing,
      hasUnavailableItems,
      warnings,
      cartError,
      totalItems,
      subtotal,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      toggleCart: () => setIsOpen((v) => !v),
      clearWarnings: () => setWarnings([]),
      clearError: () => setCartError(null),
      refreshCart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    }),
    [
      items,
      isOpen,
      isSyncing,
      hasUnavailableItems,
      warnings,
      cartError,
      totalItems,
      subtotal,
      refreshCart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
