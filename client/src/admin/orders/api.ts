import { API_BASE_URL, getAccessToken, http } from '../../shared/api/http';
import type { PaginationMeta } from '../../shared/types/api';
import type {
  AdminOrder,
  AdminOrderFullDetail,
  AdminOrderListParams,
  AdminShipmentRecord,
  BillingReconciliation,
  CourierPerformanceRow,
  CourierQuotesResponse,
  OrderStatus,
  PaymentStatus,
  PaymentTransaction,
  RefundRecord,
  WebhookEventRecord,
} from './types';

async function downloadFile(endpoint: string, params: Record<string, string | undefined>, fallback: string) {
  const url = new URL(`${API_BASE_URL}${endpoint}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v && v !== 'ALL') url.searchParams.set(k, v);
  });
  const token = getAccessToken();
  const res = await fetch(url.toString(), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) {
    let msg = 'Download failed.';
    try {
      const json = await res.json();
      if (json?.error?.message) msg = json.error.message;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  const disp = res.headers.get('Content-Disposition') || '';
  const match = disp.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallback;
  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export const adminOrdersApi = {
  async list(
    params: AdminOrderListParams = {}
  ): Promise<{ items: AdminOrder[]; meta: PaginationMeta }> {
    const res = await http.get<AdminOrder[]>('/admin/orders', { params: { ...params } });
    return {
      items: res.data,
      meta: res.meta || { page: params.page || 1, limit: params.limit || 20, total: res.data.length, total_pages: 1 },
    };
  },

  async exportCsv(params: AdminOrderListParams = {}): Promise<void> {
    await downloadFile(
      '/admin/orders/export',
      {
        search: params.search,
        status: params.status,
        shipping_status: params.shipping_status,
        payment_status: params.payment_status,
        payment_method: params.payment_method,
        date_from: params.date_from,
        date_to: params.date_to,
      },
      'dorreach-orders.csv'
    );
  },

  async getById(idOrNumber: string): Promise<AdminOrder> {
    const res = await http.get<AdminOrder>(`/admin/orders/${encodeURIComponent(idOrNumber)}`);
    return res.data;
  },

  async getFullDetail(idOrNumber: string): Promise<AdminOrderFullDetail> {
    const res = await http.get<AdminOrderFullDetail>(`/admin/orders/${encodeURIComponent(idOrNumber)}/detail`);
    return res.data;
  },

  async downloadInvoice(idOrNumber: string): Promise<void> {
    await downloadFile(
      `/admin/orders/${encodeURIComponent(idOrNumber)}/invoice`,
      {},
      `DorReach-Invoice-${idOrNumber}.pdf`
    );
  },

  async updateStatus(
    orderId: string,
    payload: {
      status: OrderStatus;
      delivery_charge?: number;
      courier_name?: string;
      tracking_id?: string;
      tracking_url?: string;
      note?: string;
    }
  ): Promise<AdminOrder> {
    const res = await http.post<AdminOrder>(`/admin/orders/${orderId}/status`, payload);
    return res.data;
  },

  async cancelOrder(orderId: string, reason?: string): Promise<AdminOrder> {
    const res = await http.post<AdminOrder>(`/admin/orders/${orderId}/cancel`, { reason });
    return res.data;
  },

  async refundOrder(
    orderId: string,
    payload: { amount?: number; reason: string }
  ): Promise<{ order: AdminOrder; refund: RefundRecord }> {
    const res = await http.post<{ order: AdminOrder; refund: RefundRecord }>(
      `/admin/orders/${orderId}/refund`,
      payload
    );
    return res.data;
  },

  async overrideShipping(
    orderId: string,
    payload: {
      package_preset_code?: string;
      weight_kg?: number;
      length_cm?: number;
      breadth_cm?: number;
      height_cm?: number;
      override_reason: string;
    }
  ): Promise<AdminOrder> {
    const res = await http.patch<AdminOrder>(
      `/admin/orders/${orderId}/shipping-override`,
      payload
    );
    return res.data;
  },

  async getCourierQuotes(orderId: string): Promise<CourierQuotesResponse> {
    const res = await http.get<CourierQuotesResponse>(`/admin/orders/${orderId}/courier-quotes`);
    return res.data;
  },

  async getCourierPerformance(): Promise<CourierPerformanceRow[]> {
    const res = await http.get<CourierPerformanceRow[]>('/admin/orders/courier-performance');
    return res.data;
  },

  async updateShippingBilling(
    orderId: string,
    payload: {
      billed_freight_charge: number;
      additional_weight_charge?: number;
      rto_charge?: number;
      cod_fee_actual?: number;
      other_adjustment?: number;
      reconciliation_note?: string;
    }
  ): Promise<{ shipment: AdminShipmentRecord; billing_reconciliation: BillingReconciliation }> {
    const res = await http.patch<{
      shipment: AdminShipmentRecord;
      billing_reconciliation: BillingReconciliation;
    }>(`/admin/orders/${orderId}/shipping-billing`, payload);
    return res.data;
  },

  async createShipment(
    orderId: string,
    payload: {
      courier_company_id?: number;
      courier_override_reason?: string;
      package_preset_code?: string;
      weight_kg?: number;
      length_cm?: number;
      breadth_cm?: number;
      height_cm?: number;
      override_reason?: string;
      generate_manifest?: boolean;
    } = {}
  ): Promise<{ order: AdminOrder; shipment: AdminShipmentRecord }> {
    const res = await http.post<{ order: AdminOrder; shipment: AdminShipmentRecord }>(
      `/admin/orders/${orderId}/create-shipment`,
      payload
    );
    return res.data;
  },

  async syncTracking(orderId: string): Promise<{ awb_number: string; latest_mapped_status: string | null }> {
    const res = await http.post<{ awb_number: string; latest_mapped_status: string | null }>(
      `/admin/orders/${orderId}/sync-tracking`
    );
    return res.data;
  },

  async updateTracking(
    orderId: string,
    payload: {
      courier_name?: string;
      tracking_id?: string;
      tracking_url?: string;
      note?: string;
    }
  ): Promise<AdminOrder> {
    const res = await http.patch<AdminOrder>(`/admin/orders/${orderId}/tracking`, payload);
    return res.data;
  },

  async updatePayment(
    orderId: string,
    payload: {
      payment_status: PaymentStatus;
      payment_reference?: string;
      note?: string;
    }
  ): Promise<AdminOrder> {
    const res = await http.patch<AdminOrder>(`/admin/orders/${orderId}/payment`, payload);
    return res.data;
  },

  async listFailedPayments(page = 1): Promise<{ items: PaymentTransaction[]; meta: PaginationMeta }> {
    const res = await http.get<PaymentTransaction[]>('/admin/orders/payments/failed', {
      params: { page, limit: 20 },
    });
    return {
      items: res.data,
      meta: res.meta || { page, limit: 20, total: res.data.length, total_pages: 1 },
    };
  },

  async listWebhooks(page = 1, provider?: string): Promise<{ items: WebhookEventRecord[]; meta: PaginationMeta }> {
    const res = await http.get<WebhookEventRecord[]>('/admin/orders/webhooks', {
      params: { page, limit: 30, provider },
    });
    return {
      items: res.data,
      meta: res.meta || { page, limit: 30, total: res.data.length, total_pages: 1 },
    };
  },
};
