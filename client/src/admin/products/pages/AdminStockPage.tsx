import React, { useCallback, useEffect, useState } from 'react';
import { Boxes, Minus, Plus, Search } from 'lucide-react';
import { adminProductsApi } from '../api';
import { adminSettingsApi } from '../../settings/api';
import type { StockOverviewRow } from '../types';
import { resolveMediaUrl } from '../../../shared/api/http';
import { formatINR } from '../../../shared/utils/format';
import { ApiClientError } from '../../../shared/types/api';
import { Badge, Button, EmptyState, ErrorBanner, Loader, Table } from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

export const AdminStockPage: React.FC = () => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Filter product or SKU...',
    'Loading stock levels...',
    'No matching variants',
    'All items match healthy stock levels for the selected filter.',
    'Product',
    'Pack / SKU',
    'Price',
    'Stock',
    'Status',
    'Quick Adjust',
    'Set Exact',
    'Set',
    'Decrease stock by 1',
    'Increase stock by 1',
  ]);
  const [rows, setRows] = useState<StockOverviewRow[]>([]);
  const [threshold, setThreshold] = useState(10);
  const [filterMode, setFilterMode] = useState<'all' | 'low' | 'out'>('all');
  const [search, setSearch] = useState('');
  const [exactInputs, setExactInputs] = useState<Record<string, string>>({});
  const [busySku, setBusySku] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminSettingsApi
      .get()
      .then((s) => setThreshold(s.low_stock_threshold))
      .catch(() => {});
  }, []);

  const loadStock = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminProductsApi.listStock({
        filter_mode: filterMode,
        threshold,
        search: search.trim() || undefined,
      });
      setRows(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load stock overview.');
    } finally {
      setIsLoading(false);
    }
  }, [filterMode, search, threshold]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadStock();
    }, 200);
    return () => window.clearTimeout(t);
  }, [loadStock]);

  const adjustDelta = async (row: StockOverviewRow, delta: number) => {
    setBusySku(row.sku);
    setError(null);
    try {
      await adminProductsApi.updateStock(row.product_id, row.sku, { delta });
      await loadStock();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Stock update failed.');
    } finally {
      setBusySku(null);
    }
  };

  const setExactStock = async (row: StockOverviewRow) => {
    const raw = exactInputs[row.sku];
    const parsed = Number(raw);
    if (raw === undefined || raw === '' || Number.isNaN(parsed) || parsed < 0) {
      setError('Enter a valid non-negative stock quantity.');
      return;
    }
    setBusySku(row.sku);
    setError(null);
    try {
      await adminProductsApi.updateStock(row.product_id, row.sku, { stock: Math.floor(parsed) });
      setExactInputs((prev) => ({ ...prev, [row.sku]: '' }));
      await loadStock();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Stock update failed.');
    } finally {
      setBusySku(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
          {t('admin.stock.title')}
        </h1>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-[#123F27]/12 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['all', t('common.all')],
            ['low', t('admin.stock.lowStock')],
            ['out', t('admin.stock.outOfStock')],
          ] as const).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilterMode(mode)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                filterMode === mode
                  ? 'bg-[#123F27] text-white'
                  : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#687269] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('Filter product or SKU...')}
            className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
          />
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={tr('Loading stock levels...')} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={tr('No matching variants')}
          description={tr('All items match healthy stock levels for the selected filter.')}
          icon={<Boxes className="w-6 h-6" />}
        />
      ) : (
        <Table headers={[tr('Product'), tr('Pack / SKU'), tr('Price'), tr('Stock'), tr('Status'), tr('Quick Adjust'), tr('Set Exact')]}>
          {rows.map((row) => {
            const busy = busySku === row.sku;
            return (
              <tr key={row.sku} className="hover:bg-[#FAF8EF]/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {row.image ? (
                      <img
                        src={resolveMediaUrl(row.image)}
                        alt={row.product_name}
                        className="w-9 h-9 rounded-lg object-cover bg-[#FAF8EF] shrink-0"
                      />
                    ) : null}
                    <div>
                      <div className="font-bold text-[#123F27]">{row.product_name}</div>
                      <div className="text-[11px] text-[#687269]">{row.category_name}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold">{row.pack_size}</div>
                  <div className="font-mono text-[11px] text-[#687269]">{row.sku}</div>
                </td>
                <td className="px-4 py-3 font-semibold">{formatINR(row.price)}</td>
                <td className="px-4 py-3 font-bold text-[#123F27]">{row.stock}</td>
                <td className="px-4 py-3">
                  <Badge tone={row.stock <= 0 ? 'rose' : row.stock <= threshold ? 'amber' : 'green'}>
                    {row.stock < 0
                      ? `${t('admin.stock.shortage')} (${row.stock})`
                      : row.stock === 0
                        ? t('admin.stock.outOfStock')
                        : row.stock <= threshold
                          ? t('admin.stock.lowStock')
                          : t('admin.stock.inStock')}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busy || row.stock <= 0}
                      onClick={() => void adjustDelta(row, -1)}
                      className="w-7 h-7 rounded-full border border-[#123F27]/15 bg-white hover:bg-[#EAF3DF] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                      aria-label={tr('Decrease stock by 1')}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void adjustDelta(row, 1)}
                      className="w-7 h-7 rounded-full border border-[#123F27]/15 bg-white hover:bg-[#EAF3DF] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                      aria-label={tr('Increase stock by 1')}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void adjustDelta(row, 10)}
                      className="px-2 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] text-[11px] font-bold hover:bg-[#123F27] hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      +10
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={exactInputs[row.sku] ?? ''}
                      onChange={(e) => {
                        if (/^\d*$/.test(e.target.value)) {
                          setExactInputs((prev) => ({ ...prev, [row.sku]: e.target.value }));
                        }
                      }}
                      placeholder={String(row.stock)}
                      className="w-20 px-2.5 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void setExactStock(row)}
                    >
                      {tr('Set')}
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </Table>
      )}
    </div>
  );
};
