import { http } from '../../shared/api/http';
import type {
  Address,
  CheckoutQuote,
  CreateAddressPayload,
  Order,
  PaymentMethod,
  RazorpayInitResponse,
  ServiceabilityResult,
} from './types';

export const checkoutApi = {
  async listAddresses(): Promise<Address[]> {
    const res = await http.get<Address[]>('/users/me/addresses');
    return res.data;
  },

  async createAddress(payload: CreateAddressPayload): Promise<Address> {
    const res = await http.post<Address>('/users/me/addresses', payload);
    return res.data;
  },

  async validateCheckout(payload: {
    address_id?: string;
    state?: string;
    pincode?: string;
    payment_method: PaymentMethod;
    courier_company_id?: number;
  }): Promise<CheckoutQuote> {
    const res = await http.post<CheckoutQuote>('/checkout/validate', payload);
    return res.data;
  },

  async checkServiceability(payload: {
    delivery_pincode: string;
    weight_kg?: number;
    cod: boolean;
    order_value?: number;
  }): Promise<ServiceabilityResult> {
    const res = await http.post<ServiceabilityResult>('/shipping/serviceability', payload, {
      skipAuth: true,
      skipRefresh: true,
    });
    return res.data;
  },

  async placeOrder(
    payload: {
      address_id: string;
      payment_method: PaymentMethod;
      customer_note?: string;
      courier_company_id?: number;
    },
    idempotencyKey: string
  ): Promise<Order> {
    const res = await http.post<Order>('/orders', payload, { idempotencyKey });
    return res.data;
  },

  async createRazorpayOrder(
    payload: {
      address_id?: string;
      order_id?: string;
      customer_note?: string;
      courier_company_id?: number;
    },
    idempotencyKey?: string
  ): Promise<RazorpayInitResponse> {
    const res = await http.post<RazorpayInitResponse>(
      '/payments/razorpay/create-order',
      payload,
      { idempotencyKey }
    );
    return res.data;
  },

  async verifyRazorpayPayment(payload: {
    order_id: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<Order> {
    const res = await http.post<Order>('/payments/razorpay/verify', payload);
    return res.data;
  },

  async markRazorpayFailed(payload: {
    order_id: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    error_code?: string;
    error_description?: string;
  }): Promise<Order> {
    const res = await http.post<Order>('/payments/razorpay/mark-failed', payload);
    return res.data;
  },

  async getOrderByNumber(orderNumber: string): Promise<Order> {
    const res = await http.get<Order>(`/orders/${encodeURIComponent(orderNumber)}`);
    return res.data;
  },
};
