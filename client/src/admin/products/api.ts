import { http } from '../../shared/api/http';
import type { PaginationMeta } from '../../shared/types/api';
import type {
  AdminProduct,
  AdminProductListParams,
  ProductPayload,
  StockOverviewRow,
} from './types';

export const adminProductsApi = {
  async list(
    params: AdminProductListParams = {}
  ): Promise<{ items: AdminProduct[]; meta: PaginationMeta }> {
    const res = await http.get<AdminProduct[]>('/admin/products', { params: { ...params } });
    return {
      items: res.data,
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: res.data.length, total_pages: 1 },
    };
  },

  async getById(id: string): Promise<AdminProduct> {
    const res = await http.get<AdminProduct>(`/admin/products/${id}`);
    return res.data;
  },

  async create(payload: ProductPayload): Promise<AdminProduct> {
    const res = await http.post<AdminProduct>('/admin/products', payload);
    return res.data;
  },

  async update(id: string, payload: Partial<ProductPayload>): Promise<AdminProduct> {
    const res = await http.patch<AdminProduct>(`/admin/products/${id}`, payload);
    return res.data;
  },

  async updateStatus(
    id: string,
    payload: { active?: boolean; featured?: boolean }
  ): Promise<AdminProduct> {
    const res = await http.patch<AdminProduct>(`/admin/products/${id}/status`, payload);
    return res.data;
  },

  async uploadImage(file: File): Promise<string> {
    const form = new FormData();
    form.append('file', file);
    const res = await http.post<{ url: string }>('/admin/products/upload-image', form);
    return res.data.url;
  },

  async uploadVideo(
    file: File
  ): Promise<{
    url: string;
    original_size_bytes: number;
    final_size_bytes: number;
    compressed: boolean;
  }> {
    const form = new FormData();
    form.append('file', file);
    const res = await http.post<{
      url: string;
      original_size_bytes: number;
      final_size_bytes: number;
      compressed: boolean;
    }>('/admin/products/upload-video', form);
    return res.data;
  },

  async listStock(params: {
    filter_mode?: 'all' | 'low' | 'out';
    threshold?: number;
    search?: string;
  }): Promise<StockOverviewRow[]> {
    const res = await http.get<StockOverviewRow[]>('/admin/products/stock', {
      params: { ...params },
    });
    return res.data;
  },

  async updateStock(
    productId: string,
    sku: string,
    payload: { stock?: number; delta?: number }
  ): Promise<AdminProduct> {
    const res = await http.patch<AdminProduct>(
      `/admin/products/${productId}/variants/${encodeURIComponent(sku)}/stock`,
      payload
    );
    return res.data;
  },
};
