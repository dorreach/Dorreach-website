import { useEffect, useState } from 'react';
import { ApiClientError, type PaginationMeta } from '../../../shared/types/api';
import { catalogApi } from '../api';
import type { Category, Product, ProductListParams } from '../types';

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    catalogApi
      .getCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load categories.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { categories, isLoading, error };
}

export function useProducts(params: ProductListParams) {
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: params.page || 1,
    limit: params.limit || 12,
    total: 0,
    total_pages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const key = JSON.stringify(params);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    catalogApi
      .listProducts(JSON.parse(key) as ProductListParams)
      .then((res) => {
        if (active) {
          setProducts(res.items);
          setMeta(res.meta);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load products.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [key, reloadKey]);

  return {
    products,
    meta,
    isLoading,
    error,
    reload: () => setReloadKey((k) => k + 1),
  };
}
