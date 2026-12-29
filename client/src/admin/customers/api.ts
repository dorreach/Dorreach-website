import { http } from '../../shared/api/http';
import type { PaginationMeta } from '../../shared/types/api';
import type { CustomerDetailResponse, CustomerSummary } from './types';

export const adminCustomersApi = {
  async list(params: {
    search?: string;
    is_blocked?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ items: CustomerSummary[]; meta: PaginationMeta }> {
    const res = await http.get<CustomerSummary[]>('/admin/customers', { params: { ...params } });
    return {
      items: res.data,
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: res.data.length, total_pages: 1 },
    };
  },

  async getDetail(id: string, page = 1): Promise<CustomerDetailResponse> {
    const res = await http.get<CustomerDetailResponse>(`/admin/customers/${id}`, {
      params: { page, limit: 10 },
    });
    return res.data;
  },

  async setBlocked(id: string, is_blocked: boolean): Promise<CustomerSummary> {
    const res = await http.patch<CustomerSummary>(`/admin/customers/${id}/block`, { is_blocked });
    return res.data;
  },
};
