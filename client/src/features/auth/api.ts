import { http } from '../../shared/api/http';
import { AuthSessionResponse, AuthUser, LoginPayload, RegisterPayload } from './types';

let inFlightRefreshCall: Promise<AuthSessionResponse> | null = null;

export const authApi = {
  async register(payload: RegisterPayload): Promise<AuthSessionResponse> {
    const res = await http.post<AuthSessionResponse>('/auth/register', payload, {
      skipAuth: true,
      skipRefresh: true,
    });
    return res.data;
  },

  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    const res = await http.post<AuthSessionResponse>('/auth/login', payload, {
      skipAuth: true,
      skipRefresh: true,
    });
    return res.data;
  },

  async refresh(): Promise<AuthSessionResponse> {
    if (!inFlightRefreshCall) {
      inFlightRefreshCall = http
        .post<AuthSessionResponse>('/auth/refresh', undefined, {
          skipAuth: true,
          skipRefresh: true,
        })
        .then((res) => res.data)
        .finally(() => {
          inFlightRefreshCall = null;
        });
    }
    return inFlightRefreshCall;
  },

  async logout(): Promise<void> {
    await http.post<{ message: string }>('/auth/logout', undefined, {
      skipAuth: true,
      skipRefresh: true,
    });
  },

  async getMe(): Promise<AuthUser> {
    const res = await http.get<AuthUser>('/auth/me');
    return res.data;
  },
};
