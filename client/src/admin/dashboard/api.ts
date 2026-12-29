import { http } from '../../shared/api/http';
import type { DashboardSummary } from './types';

export const adminDashboardApi = {
  async getSummary(): Promise<DashboardSummary> {
    const res = await http.get<DashboardSummary>('/admin/dashboard/summary');
    return res.data;
  },
};
