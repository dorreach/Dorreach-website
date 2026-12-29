import { http } from '../../shared/api/http';
import type { AdminCategory, CategoryFormPayload } from './types';

export const adminCategoriesApi = {
  async list(): Promise<AdminCategory[]> {
    const res = await http.get<AdminCategory[]>('/admin/categories');
    return res.data;
  },

  async create(payload: CategoryFormPayload): Promise<AdminCategory> {
    const res = await http.post<AdminCategory>('/admin/categories', payload);
    return res.data;
  },

  async update(id: string, payload: Partial<CategoryFormPayload>): Promise<AdminCategory> {
    const res = await http.patch<AdminCategory>(`/admin/categories/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await http.delete(`/admin/categories/${id}`);
  },

  async uploadImage(file: File): Promise<string> {
    const form = new FormData();
    form.append('file', file);
    const res = await http.post<{ url: string }>('/admin/categories/upload-image', form);
    return res.data.url;
  },
};
