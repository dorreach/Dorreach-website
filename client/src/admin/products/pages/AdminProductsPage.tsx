import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Search, ShoppingBag, Star } from 'lucide-react';
import { adminCategoriesApi } from '../../categories/api';
import type { AdminCategory } from '../../categories/types';
import { adminProductsApi } from '../api';
import type { AdminProduct } from '../types';
import { ProductFormModal } from '../components/ProductFormModal';
import { resolveMediaUrl } from '../../../shared/api/http';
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
import { useTranslatedList, useTranslation } from '../../../i18n';

export const AdminProductsPage: React.FC = () => {
  const { t } = useTranslation();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 15, total: 0, total_pages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [prodRes, catRes] = await Promise.all([
        adminProductsApi.list({
          search: search.trim() || undefined,
          category: categoryFilter === 'all' ? undefined : categoryFilter,
          low_stock: lowStockOnly,
          page,
          limit: 15,
        }),
        adminCategoriesApi.list(),
      ]);
      setProducts(prodRes.items);
      setMeta(prodRes.meta);
      setCategories(catRes);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load products.');
    } finally {
      setIsLoading(false);
    }
  }, [search, categoryFilter, lowStockOnly, page]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadData();
    }, 200);
    return () => window.clearTimeout(t);
  }, [loadData]);

  const toggleStatus = async (prod: AdminProduct, field: 'active' | 'featured') => {
    setError(null);
    try {
      await adminProductsApi.updateStatus(prod.id, { [field]: !prod[field] });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update status.');
    }
  };

  const tr = useTranslatedList([
    ...products.flatMap((p) => [p.name, p.category_name]),
    ...categories.map((c) => c.name),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
            {t('admin.nav.products')}
          </h1>
        </div>
        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          {t('admin.products.addProduct')}
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-[#123F27]/12 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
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

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
          >
            <option value="all">{t('common.all')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {tr(c.name)}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#123F27] cursor-pointer">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => {
                setLowStockOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-[#123F27]"
            />
            <span>{t('admin.stock.lowStock')}</span>
          </label>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={t('common.loading')} />
      ) : products.length === 0 ? (
        <EmptyState
          title={t('products.emptyTitle')}
          icon={<ShoppingBag className="w-6 h-6" />}
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              {t('admin.products.addProduct')}
            </Button>
          }
        />
      ) : (
        <>
          <Table headers={[t('admin.products.productName'), t('admin.products.category'), t('admin.products.variants'), t('admin.products.price'), t('admin.nav.stock'), 'Shipping (Internal)', t('products.sortFeatured'), t('common.active'), t('common.edit')]}>
            {products.map((prod) => (
              <tr key={prod.id} className="hover:bg-[#FAF8EF]/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {prod.images[0] ? (
                      <img
                        src={resolveMediaUrl(prod.images[0])}
                        alt={prod.name}
                        className="w-11 h-11 rounded-xl object-cover bg-[#FAF8EF] shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-[#123F27] truncate max-w-[220px]">{prod.name}</div>
                      <div className="font-mono text-[11px] text-[#687269]">{prod.slug}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{prod.category_name}</td>
                <td className="px-4 py-3">
                  <Badge tone="neutral">{prod.variants.length}</Badge>
                </td>
                <td className="px-4 py-3 font-bold text-[#123F27]">{formatINR(prod.min_price)}</td>
                <td className="px-4 py-3">
                  <Badge
                    tone={
                      prod.total_stock === 0 ? 'rose' : prod.total_stock <= 10 ? 'amber' : 'green'
                    }
                  >
                    {prod.total_stock}
                  </Badge>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-[11px]">
                  {prod.shipping_complete ? (
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[#123F27]">
                        {((prod.final_packed_weight_grams || 0) / 1000).toFixed(2)} kg
                      </div>
                      <div className="text-[#687269]">
                        {prod.length_cm}×{prod.breadth_cm}×{prod.height_cm} cm
                        {prod.fragile_or_liquid ? ' • Fragile' : ''}
                      </div>
                    </div>
                  ) : (
                    <Badge tone="amber">Incomplete</Badge>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void toggleStatus(prod, 'featured')}
                    aria-label="Toggle featured"
                    className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                      prod.featured ? 'text-[#c9a54d] bg-[#D9B65D]/15' : 'text-[#687269] hover:bg-[#EAF3DF]'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${prod.featured ? 'fill-current' : ''}`} />
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void toggleStatus(prod, 'active')}
                    className="cursor-pointer"
                  >
                    <Badge tone={prod.active ? 'green' : 'rose'}>
                      {prod.active ? t('common.active') : t('common.inactive')}
                    </Badge>
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(prod);
                      setModalOpen(true);
                    }}
                    aria-label={`Edit ${prod.name}`}
                    className="p-2 rounded-lg text-[#123F27] hover:bg-[#EAF3DF] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}

      <ProductFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => void loadData()}
        categories={categories}
        editingProduct={editing}
      />
    </div>
  );
};
