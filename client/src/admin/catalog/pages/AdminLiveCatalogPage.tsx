import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye, EyeOff, Search } from 'lucide-react';
import { catalogCmsApi } from '../api';
import { CATALOG_CATEGORY_OPTIONS, type CatalogListing } from '../types';
import { CatalogFormModal } from '../components/CatalogFormModal';
import { http, resolveMediaUrl } from '../../../shared/api/http';
import type { AdminProduceListing } from '../../leads/types';
import { ApiClientError, type PaginationMeta } from '../../../shared/types/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Loader,
  Modal,
  Pagination,
  Table,
} from '../../../shared/components';
import { useTranslatedList } from '../../../i18n';

export const AdminLiveCatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const fromProduceId = searchParams.get('fromProduce');

  const tr = useTranslatedList([
    'Live Catalog Management',
    'Add, edit, hide, or remove public farm & mill produce listings. Farmer phone numbers are never shown publicly.',
    'Add Catalog Listing',
    'Search code, crop, district...',
    'All Categories',
    'All Availability',
    'Fresh Stock',
    'Upcoming Harvest',
    'Loading catalog...',
    'No catalog listings found',
    'Shown',
    'Hidden',
    'Delete Catalog Listing?',
    'Cancel',
    'Delete',
  ]);

  const [items, setItems] = useState<CatalogListing[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, total_pages: 1 });
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [availFilter, setAvailFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogListing | null>(null);
  const [prefillProduce, setPrefillProduce] = useState<AdminProduceListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CatalogListing | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await catalogCmsApi.listAdmin({
        search: search.trim() || undefined,
        crop_category: categoryFilter === 'All' ? undefined : categoryFilter,
        availability: availFilter === 'All' ? undefined : availFilter,
        page,
        limit: 20,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load catalog.');
    } finally {
      setIsLoading(false);
    }
  }, [search, categoryFilter, availFilter, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadList();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadList]);

  // If navigated via "Create catalog listing" from an approved Produce Listing
  useEffect(() => {
    if (!fromProduceId) return;
    let active = true;
    http
      .get<AdminProduceListing>(`/admin/produce-listings/${fromProduceId}`)
      .then((res) => {
        if (!active) return;
        if (res.data.status !== 'APPROVED') {
          setError('Only APPROVED produce listings can be copied into the Live Catalog.');
          return;
        }
        setEditing(null);
        setPrefillProduce(res.data);
        setModalOpen(true);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Could not load approved listing.');
        }
      });
    return () => {
      active = false;
    };
  }, [fromProduceId]);

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setPrefillProduce(null);
    if (fromProduceId) {
      searchParams.delete('fromProduce');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleToggleVisible = async (row: CatalogListing) => {
    setError(null);
    try {
      await catalogCmsApi.update(row.id, { active: !(row.active ?? true) });
      await loadList();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to toggle visibility.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    try {
      await catalogCmsApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadList();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Delete failed.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
            {tr('Live Catalog Management')}
          </h1>
          <p className="text-xs sm:text-sm text-[#687269] mt-0.5">
            {tr('Add, edit, hide, or remove public farm & mill produce listings. Farmer phone numbers are never shown publicly.')}
          </p>
        </div>
        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setEditing(null);
            setPrefillProduce(null);
            setModalOpen(true);
          }}
        >
          {tr('Add Catalog Listing')}
        </Button>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-[#123F27]/12 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#687269] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={tr('Search code, crop, district...')}
            className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
        >
          <option value="All">{tr('All Categories')}</option>
          {CATALOG_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={availFilter}
          onChange={(e) => {
            setAvailFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
        >
          <option value="All">{tr('All Availability')}</option>
          <option value="Fresh Stock">{tr('Fresh Stock')}</option>
          <option value="Upcoming Harvest">{tr('Upcoming Harvest')}</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={tr('Loading catalog...')} />
      ) : items.length === 0 ? (
        <EmptyState title={tr('No catalog listings found')} />
      ) : (
        <>
          <Table headers={['Code', 'Crop / Category', 'Location', 'Availability', 'Visible', 'Actions']}>
            {items.map((row) => (
              <tr key={row.id} className="hover:bg-[#FAF8EF]/60">
                <td className="px-4 py-3 font-mono text-xs font-bold text-[#123F27] whitespace-nowrap">
                  {row.listing_code}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {row.photos[0]?.url && (
                      <img
                        src={resolveMediaUrl(row.photos[0].url)}
                        alt={row.crop_name}
                        className="w-10 h-10 rounded-lg object-cover bg-[#FAF8EF] shrink-0"
                      />
                    )}
                    <div>
                      <div className="font-bold text-[#123F27] text-xs">{row.crop_name}</div>
                      <div className="text-[11px] text-[#687269]">
                        {row.crop_category} • {row.supplier_type}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#687269]">
                  {row.district}, {row.state}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={row.availability === 'Fresh Stock' ? 'green' : 'gold'}>
                    {row.availability}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void handleToggleVisible(row)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      row.active !== false
                        ? 'bg-[#EAF3DF] text-[#123F27]'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {row.active !== false ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{row.active !== false ? tr('Shown') : tr('Hidden')}</span>
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(row);
                        setPrefillProduce(null);
                        setModalOpen(true);
                      }}
                      className="p-2 rounded-lg text-[#123F27] hover:bg-[#EAF3DF] cursor-pointer"
                      aria-label={`Edit ${row.listing_code}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(row)}
                      className="p-2 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Delete ${row.listing_code}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}

      <CatalogFormModal
        isOpen={modalOpen}
        onClose={closeModal}
        onSaved={() => void loadList()}
        editing={editing}
        prefillFromProduce={prefillProduce}
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={tr('Delete Catalog Listing?')}
        subtitle={deleteTarget ? `${deleteTarget.listing_code} — ${deleteTarget.crop_name}` : ''}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>
              {tr('Cancel')}
            </Button>
            <Button variant="danger" size="sm" isLoading={isDeleting} onClick={() => void handleDelete()}>
              {tr('Delete')}
            </Button>
          </>
        }
      >
        <p className="text-xs text-[#687269]">
          This permanently removes the listing from MongoDB and the public Live Catalog.
        </p>
      </Modal>
    </div>
  );
};
