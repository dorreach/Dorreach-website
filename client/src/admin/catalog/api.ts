import { http } from '../../shared/api/http';
import type { PaginationMeta } from '../../shared/types/api';
import type {
  CatalogFiltersResponse,
  CatalogFormPayload,
  CatalogListing,
} from './types';

export const catalogCmsApi = {
  async listPublic(params: {
    availability?: string;
    readiness_status?: string;
    business_purpose?: string;
    crop_category?: string;
    quality_processing?: string;
    state?: string;
    district?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: CatalogListing[]; meta: PaginationMeta }> {
    const res = await http.get<CatalogListing[]>('/catalog', {
      params,
      skipAuth: true,
      skipRefresh: true,
    });
    return {
      items: res.data,
      meta: res.meta || { page: 1, limit: 50, total: res.data.length, total_pages: 1 },
    };
  },

  async getPublicFilters(state?: string): Promise<CatalogFiltersResponse> {
    const res = await http.get<CatalogFiltersResponse>('/catalog/filters', {
      params: state && state !== 'All' ? { state } : undefined,
      skipAuth: true,
      skipRefresh: true,
    });
    return res.data;
  },

  async listAdmin(params: {
    availability?: string;
    crop_category?: string;
    active?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: CatalogListing[]; meta: PaginationMeta }> {
    const res = await http.get<CatalogListing[]>('/admin/catalog', { params });
    return {
      items: res.data,
      meta: res.meta || { page: 1, limit: 20, total: res.data.length, total_pages: 1 },
    };
  },

  async uploadPhoto(file: File): Promise<string> {
    const fd = new FormData();
    fd.append('file', file);
    const res = await http.post<{ url: string }>('/admin/catalog/upload-photo', fd);
    return res.data.url;
  },

  async create(payload: CatalogFormPayload): Promise<CatalogListing> {
    const res = await http.post<CatalogListing>('/admin/catalog', payload);
    return res.data;
  },

  async update(id: string, payload: Partial<CatalogFormPayload>): Promise<CatalogListing> {
    const res = await http.patch<CatalogListing>(`/admin/catalog/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await http.delete(`/admin/catalog/${id}`);
  },
};
