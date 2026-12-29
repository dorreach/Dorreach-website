import { http } from '../../shared/api/http';
import type { AuthUser } from '../auth/types';
import type { AddressPayload, UserAddress } from './types';

export const profileApi = {
  async getProfile(): Promise<AuthUser> {
    const res = await http.get<AuthUser>('/users/me');
    return res.data;
  },

  async updateProfile(payload: {
    name?: string;
    email?: string | null;
    phone?: string | null;
    preferred_language?: string | null;
  }): Promise<AuthUser> {
    const res = await http.patch<AuthUser>('/users/me', payload);
    return res.data;
  },

  async changePassword(payload: { current_password: string; new_password: string }): Promise<string> {
    const res = await http.post<{ message: string }>('/users/me/change-password', payload);
    return res.data.message;
  },

  async listAddresses(): Promise<UserAddress[]> {
    const res = await http.get<UserAddress[]>('/users/me/addresses');
    return res.data;
  },

  async createAddress(payload: AddressPayload): Promise<UserAddress> {
    const res = await http.post<UserAddress>('/users/me/addresses', payload);
    return res.data;
  },

  async updateAddress(id: string, payload: Partial<AddressPayload>): Promise<UserAddress> {
    const res = await http.patch<UserAddress>(`/users/me/addresses/${id}`, payload);
    return res.data;
  },

  async setDefaultAddress(id: string): Promise<UserAddress> {
    const res = await http.patch<UserAddress>(`/users/me/addresses/${id}/default`);
    return res.data;
  },

  async deleteAddress(id: string): Promise<void> {
    await http.delete(`/users/me/addresses/${id}`);
  },
};
