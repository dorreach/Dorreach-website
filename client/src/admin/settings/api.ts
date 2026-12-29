import { http } from '../../shared/api/http';
import type {
  GstSettings,
  PaymentSettings,
  ShippingSettings,
  StoreSettings,
  UpdateStoreSettingsPayload,
} from './types';

export const adminSettingsApi = {
  async get(): Promise<StoreSettings> {
    const res = await http.get<StoreSettings>('/admin/settings');
    return res.data;
  },
  async update(payload: Partial<UpdateStoreSettingsPayload>): Promise<StoreSettings> {
    const res = await http.patch<StoreSettings>('/admin/settings', payload);
    return res.data;
  },
  async getGst(): Promise<GstSettings> {
    const res = await http.get<GstSettings>('/admin/settings/gst');
    return res.data;
  },
  async updateGst(payload: Partial<GstSettings>): Promise<GstSettings> {
    const res = await http.patch<GstSettings>('/admin/settings/gst', payload);
    return res.data;
  },
  async getPayment(): Promise<PaymentSettings> {
    const res = await http.get<PaymentSettings>('/admin/settings/payment');
    return res.data;
  },
  async updatePayment(payload: Partial<PaymentSettings>): Promise<PaymentSettings> {
    const res = await http.patch<PaymentSettings>('/admin/settings/payment', payload);
    return res.data;
  },
  async getShipping(): Promise<ShippingSettings> {
    const res = await http.get<ShippingSettings>('/admin/settings/shipping');
    return res.data;
  },
  async updateShipping(payload: Partial<ShippingSettings>): Promise<ShippingSettings> {
    const res = await http.patch<ShippingSettings>('/admin/settings/shipping', payload);
    return res.data;
  },
};
