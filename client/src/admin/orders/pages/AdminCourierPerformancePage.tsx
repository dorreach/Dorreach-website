import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart3, Truck } from 'lucide-react';
import { adminOrdersApi } from '../api';
import type { CourierPerformanceRow } from '../types';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError } from '../../../shared/types/api';
import { EmptyState, ErrorBanner, Loader, Table } from '../../../shared/components';

export const AdminCourierPerformancePage: React.FC = () => {
  const [rows, setRows] = useState<CourierPerformanceRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminOrdersApi
      .getCourierPerformance()
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Unable to load courier performance.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D8B38] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Orders</span>
        </Link>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27] flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-[#4D8B38]" />
          <span>Courier Performance &amp; Billing Variance</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#687269]">
          Track delivery success, RTO rate, average quoted vs actual billed charges, and billing variance across Shiprocket couriers.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label="Loading courier analytics..." />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No Shiprocket shipments recorded yet."
          icon={<Truck className="w-6 h-6" />}
        />
      ) : (
        <Table
          headers={[
            'Courier Partner',
            'Shipments',
            'Delivered',
            'In Transit',
            'RTO / Failed',
            'Avg Rating',
            'Avg Quoted',
            'Avg Final Billed',
            'Total Variance',
          ]}
        >
          {rows.map((r) => (
            <tr key={`${r.courier_company_id ?? 'na'}-${r.courier_name}`} className="hover:bg-[#FAF8EF]/60">
              <td className="px-4 py-3">
                <div className="font-bold text-[#123F27]">{r.courier_name}</div>
                {r.courier_company_id && (
                  <div className="text-[11px] font-mono text-[#687269]">ID: {r.courier_company_id}</div>
                )}
              </td>
              <td className="px-4 py-3 font-semibold">{r.total_shipments}</td>
              <td className="px-4 py-3 text-[#4D8B38] font-bold">
                {r.delivered} ({r.delivery_rate_pct}%)
              </td>
              <td className="px-4 py-3">{r.in_transit}</td>
              <td className="px-4 py-3 text-rose-700 font-semibold">
                {r.rto_or_returned} / {r.delivery_failed} ({r.rto_rate_pct}%)
              </td>
              <td className="px-4 py-3">{r.avg_rating ? r.avg_rating.toFixed(1) : '—'}</td>
              <td className="px-4 py-3">
                {r.avg_quoted_total !== null && r.avg_quoted_total !== undefined
                  ? formatINR(r.avg_quoted_total)
                  : '—'}
              </td>
              <td className="px-4 py-3 font-semibold">
                {r.avg_final_billed !== null && r.avg_final_billed !== undefined
                  ? formatINR(r.avg_final_billed)
                  : '—'}
              </td>
              <td
                className={`px-4 py-3 font-bold ${
                  r.total_billing_variance > 0
                    ? 'text-rose-700'
                    : r.total_billing_variance < 0
                    ? 'text-[#4D8B38]'
                    : 'text-[#687269]'
                }`}
              >
                {r.total_billing_variance >= 0 ? '+' : ''}
                {formatINR(r.total_billing_variance)}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
};
