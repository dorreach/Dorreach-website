import { http } from '../../shared/api/http';
import type { PaginationMeta } from '../../shared/types/api';
import type {
  BlogCategoryCount,
  BlogFormPayload,
  BlogPost,
  BlogPostDetail,
  BlogStatus,
} from './types';

export const blogApi = {
  async listPublic(params: {
    category?: string;
    tag?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: BlogPost[]; meta: PaginationMeta }> {
    const res = await http.get<BlogPost[]>('/blog', {
      params,
      skipAuth: true,
      skipRefresh: true,
    });
    return {
      items: res.data,
      meta: res.meta || { page: 1, limit: 20, total: res.data.length, total_pages: 1 },
    };
  },

  async getCategories(): Promise<BlogCategoryCount[]> {
    const res = await http.get<BlogCategoryCount[]>('/blog/categories', {
      skipAuth: true,
      skipRefresh: true,
    });
    return res.data;
  },

  async getPublicBySlug(slug: string): Promise<BlogPostDetail> {
    const res = await http.get<BlogPostDetail>(`/blog/${encodeURIComponent(slug)}`, {
      skipAuth: true,
      skipRefresh: true,
    });
    return res.data;
  },

  async listAdmin(params: {
    category?: string;
    status?: BlogStatus | '';
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: BlogPost[]; meta: PaginationMeta }> {
    const res = await http.get<BlogPost[]>('/admin/blog', {
      params: {
        category: params.category && params.category !== 'All' ? params.category : undefined,
        status: params.status || undefined,
        search: params.search?.trim() || undefined,
        page: params.page,
        limit: params.limit,
      },
    });
    return {
      items: res.data,
      meta: res.meta || { page: 1, limit: 20, total: res.data.length, total_pages: 1 },
    };
  },

  async getAdminById(postId: string): Promise<BlogPost> {
    const res = await http.get<BlogPost>(`/admin/blog/${postId}`);
    return res.data;
  },

  async uploadCover(file: File): Promise<string> {
    const fd = new FormData();
    fd.append('file', file);
    const res = await http.post<{ url: string }>('/admin/blog/upload-cover', fd);
    return res.data.url;
  },

  async create(payload: BlogFormPayload): Promise<BlogPost> {
    const res = await http.post<BlogPost>('/admin/blog', payload);
    return res.data;
  },

  async update(postId: string, payload: Partial<BlogFormPayload>): Promise<BlogPost> {
    const res = await http.patch<BlogPost>(`/admin/blog/${postId}`, payload);
    return res.data;
  },

  async remove(postId: string): Promise<void> {
    await http.delete(`/admin/blog/${postId}`);
  },
};
