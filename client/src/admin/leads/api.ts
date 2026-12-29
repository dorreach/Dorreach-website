import { API_BASE_URL, API_ORIGIN, getAccessToken, http } from '../../shared/api/http';
import type { PaginationMeta } from '../../shared/types/api';
import type {
  AdminContactMessage,
  AdminEnquiry,
  AdminProduceListing,
  EnquirySource,
  LeadBadgeCounts,
  UpdateLeadPayload,
  UpdateProducePayload,
} from './types';

export interface LeadQueryParams {
  status?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

export const adminLeadsApi = {
  async getCounts(): Promise<LeadBadgeCounts> {
    const res = await http.get<LeadBadgeCounts>('/admin/dashboard/counts');
    return res.data;
  },

  async listEnquiries(
    source: EnquirySource,
    params: LeadQueryParams
  ): Promise<{ items: AdminEnquiry[]; meta: PaginationMeta }> {
    const res = await http.get<AdminEnquiry[]>('/admin/enquiries', {
      params: { source, ...params },
    });
    return {
      items: res.data,
      meta: res.meta || { page: 1, limit: 20, total: res.data.length, total_pages: 1 },
    };
  },

  async getEnquiry(id: string): Promise<AdminEnquiry> {
    const res = await http.get<AdminEnquiry>(`/admin/enquiries/${id}`);
    return res.data;
  },

  async updateEnquiry(id: string, payload: UpdateLeadPayload): Promise<AdminEnquiry> {
    const res = await http.patch<AdminEnquiry>(`/admin/enquiries/${id}`, payload);
    return res.data;
  },

  async listContacts(
    params: LeadQueryParams & { category?: string }
  ): Promise<{ items: AdminContactMessage[]; meta: PaginationMeta }> {
    const res = await http.get<AdminContactMessage[]>('/admin/contact', {
      params: { ...params },
    });
    return {
      items: res.data,
      meta: res.meta || { page: 1, limit: 20, total: res.data.length, total_pages: 1 },
    };
  },

  async getContact(id: string): Promise<AdminContactMessage> {
    const res = await http.get<AdminContactMessage>(`/admin/contact/${id}`);
    return res.data;
  },

  async updateContact(id: string, payload: UpdateLeadPayload): Promise<AdminContactMessage> {
    const res = await http.patch<AdminContactMessage>(`/admin/contact/${id}`, payload);
    return res.data;
  },

  async listProduceListings(
    params: LeadQueryParams & { supplier_type?: string }
  ): Promise<{ items: AdminProduceListing[]; meta: PaginationMeta }> {
    const res = await http.get<AdminProduceListing[]>('/admin/produce-listings', {
      params: { ...params },
    });
    return {
      items: res.data,
      meta: res.meta || { page: 1, limit: 20, total: res.data.length, total_pages: 1 },
    };
  },

  async updateProduceListing(
    id: string,
    payload: UpdateProducePayload
  ): Promise<AdminProduceListing> {
    const res = await http.patch<AdminProduceListing>(`/admin/produce-listings/${id}`, payload);
    return res.data;
  },

  async fetchPrivatePhotoBlobUrl(photoApiPath: string): Promise<string> {
    const token = getAccessToken();
    const res = await fetch(`${API_ORIGIN}${photoApiPath}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error('Failed to load private verification photo.');
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },

  async downloadCsv(
    endpointPath: string,
    params: Record<string, string | undefined>,
    fallbackFilename: string
  ): Promise<void> {
    const url = new URL(`${API_BASE_URL}${endpointPath}`);
    Object.entries(params).forEach(([key, val]) => {
      if (val && val !== 'All') {
        url.searchParams.set(key, val);
      }
    });
    const token = getAccessToken();
    const res = await fetch(url.toString(), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error('Failed to export CSV file.');
    }
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] || fallbackFilename;
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  },
};
