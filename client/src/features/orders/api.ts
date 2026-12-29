import { API_BASE_URL, getAccessToken, http } from '../../shared/api/http';
import type { PaginationMeta } from '../../shared/types/api';
import type { OrderRecord, OrderTrackingResponse } from './types';

async function downloadAuthenticatedPdf(endpoint: string, fallbackName: string): Promise<void> {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) {
    let msg = 'Invoice is not available yet.';
    try {
      const json = await res.json();
      if (json?.error?.message) msg = json.error.message;
    } catch {
      // ignore non-json
    }
    throw new Error(msg);
  }
  const disp = res.headers.get('Content-Disposition') || '';
  const match = disp.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackName;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ordersApi = {
  async listMyOrders(params: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: OrderRecord[]; meta: PaginationMeta }> {
    const res = await http.get<OrderRecord[]>('/orders', { params: { ...params } });
    return {
      items: res.data,
      meta: res.meta || { page: params.page || 1, limit: params.limit || 10, total: res.data.length, total_pages: 1 },
    };
  },

  async getMyOrder(idOrNumber: string): Promise<OrderRecord> {
    const res = await http.get<OrderRecord>(`/orders/${encodeURIComponent(idOrNumber)}`);
    return res.data;
  },

  async getMyOrderTracking(idOrNumber: string): Promise<OrderTrackingResponse> {
    const res = await http.get<OrderTrackingResponse>(`/orders/${encodeURIComponent(idOrNumber)}/tracking`);
    return res.data;
  },

  async downloadMyInvoice(idOrNumber: string): Promise<void> {
    await downloadAuthenticatedPdf(
      `/orders/${encodeURIComponent(idOrNumber)}/invoice`,
      `DorReach-Invoice-${idOrNumber}.pdf`
    );
  },

  async cancelMyOrder(orderId: string, reason?: string): Promise<OrderRecord> {
    const res = await http.post<OrderRecord>(`/orders/${orderId}/cancel`, { reason });
    return res.data;
  },
};
