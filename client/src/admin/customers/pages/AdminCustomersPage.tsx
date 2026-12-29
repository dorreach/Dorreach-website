import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Search, Eye } from 'lucide-react';
import { adminCustomersApi } from '../api';
import type { CustomerSummary } from '../types';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError, type PaginationMeta } from '../../../shared/types/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Loader,
  Pagination,
  Table,
} from '../../../shared/components';
import { useTranslation } from '../../../i18n';

export const AdminCustomersPage: React.FC = () => {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 15, total: 0, total_pages: 1 });
  const [search, setSearch] = useState('');
  const [blockedFilter, setBlockedFilter] = useState<'all' | 'active' | 'blocked'>('all');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminCustomersApi.list({
        search: search.trim() || undefined,
        is_blocked: blockedFilter === 'all' ? undefined : blockedFilter === 'blocked',
        page,
        limit: 15,
      });
      setCustomers(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load customers.');
    } finally {
      setIsLoading(false);
    }
  }, [search, blockedFilter, page]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 200);
    return () => window.clearTimeout(t);
  }, [load]);

  const toggleBlock = async (cust: CustomerSummary) => {
    try {
      await adminCustomersApi.setBlocked(cust.id, !cust.is_blocked);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update customer.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
          {t('admin.customers.title')}
        </h1>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-[#123F27]/12 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#687269] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t('common.search')}
            className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
          />
        </div>
        <select
          value={blockedFilter}
          onChange={(e) => {
            setBlockedFilter(e.target.value as 'all' | 'active' | 'blocked');
            setPage(1);
          }}
          className="px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
        >
          <option value="all">{t('common.all')}</option>
          <option value="active">{t('common.active')}</option>
          <option value="blocked">{t('admin.customers.blocked')}</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={t('common.loading')} />
      ) : customers.length === 0 ? (
        <EmptyState
          title={t('common.noResults')}
          icon={<Users className="w-6 h-6" />}
        />
      ) : (
        <>
          <Table headers={[t('admin.customers.title'), t('navbar.contact'), t('admin.nav.orders'), t('account.orderTotal'), t('common.status'), t('common.actions')]}>
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-[#FAF8EF]/60">
                <td className="px-4 py-3 font-bold text-[#123F27]">{c.name}</td>
                <td className="px-4 py-3 text-xs text-[#687269]">
                  {c.email && <div>{c.email}</div>}
                  {c.phone && <div>{c.phone}</div>}
                </td>
                <td className="px-4 py-3">{c.order_count}</td>
                <td className="px-4 py-3 font-bold text-[#123F27]">{formatINR(c.total_spent)}</td>
                <td className="px-4 py-3">
                  <Badge tone={c.is_blocked ? 'rose' : 'green'}>
                    {c.is_blocked ? t('admin.customers.blocked') : t('common.active')}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/admin/customers/${c.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold hover:bg-[#123F27] hover:text-white transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t('common.viewDetails')}</span>
                    </Link>
                    <Button
                      size="sm"
                      variant={c.is_blocked ? 'secondary' : 'outline'}
                      onClick={() => void toggleBlock(c)}
                    >
                      {c.is_blocked ? t('admin.customers.unblock') : t('admin.customers.block')}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}
    </div>
  );
};
