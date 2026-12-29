import { http } from '../../shared/api/http';
import type { MergeCartPayloadItem, MergeCartResponse, ServerCart } from './types';

export const cartApi = {
  async getCart(): Promise<ServerCart> {
    const res = await http.get<ServerCart>('/cart');
    return res.data;
  },

  async addItem(payload: {
    product_id: string;
    sku: string;
    quantity: number;
  }): Promise<ServerCart> {
    const res = await http.post<ServerCart>('/cart/items', payload);
    return res.data;
  },

  async updateItem(sku: string, quantity: number): Promise<ServerCart> {
    const res = await http.patch<ServerCart>(`/cart/items/${encodeURIComponent(sku)}`, {
      quantity,
    });
    return res.data;
  },

  async removeItem(sku: string): Promise<ServerCart> {
    const res = await http.delete<ServerCart>(`/cart/items/${encodeURIComponent(sku)}`);
    return res.data;
  },

  async clearCart(): Promise<ServerCart> {
    const res = await http.delete<ServerCart>('/cart');
    return res.data;
  },

  async mergeGuestCart(items: MergeCartPayloadItem[]): Promise<MergeCartResponse> {
    const res = await http.post<MergeCartResponse>('/cart/merge', { items });
    return res.data;
  },
};
