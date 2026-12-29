import { http } from '../../shared/api/http';
import type { PaginationMeta } from '../../shared/types/api';
import type { Category, Product, ProductListParams } from './types';

export const catalogApi = {
  async getCategories(): Promise<Category[]> {
    const res = await http.get<Category[]>('/categories', { skipAuth: true, skipRefresh: true });
    return res.data;
  },

  async listProducts(
    params: ProductListParams = {}
  ): Promise<{ items: Product[]; meta: PaginationMeta }> {
    const res = await http.get<Product[]>('/products', {
      params: { ...params },
      skipAuth: true,
      skipRefresh: true,
    });
    return {
      items: res.data,
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: res.data.length, total_pages: 1 },
    };
  },

  async getProductBySlug(slug: string): Promise<Product> {
    const res = await http.get<Product>(`/products/${encodeURIComponent(slug)}`, {
      skipAuth: true,
      skipRefresh: true,
    });
    return res.data;
  },
};
