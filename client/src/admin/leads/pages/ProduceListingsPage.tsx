import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Phone,
  MessageCircle,
  Search,
  Eye,
  CheckCircle2,
  Calendar,
  Clock,
  ShieldAlert,
  Loader2,
  X,
  ArrowRight,
  Download,
} from 'lucide-react';
import { adminLeadsApi } from '../api';
import {
  PRODUCE_ALLOWED_TRANSITIONS,
  PRODUCE_STATUS_OPTIONS,
  SUPPLIER_TYPE_OPTIONS,
  notifyLeadsUpdated,
  type AdminProduceListing,
  type ProduceStatus,
} from '../types';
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

const STATUS_TONE: Record<ProduceStatus, 'gold' | 'amber' | 'green' | 'rose'> = {
  SUBMITTED: 'gold',
  UNDER_VERIFICATION: 'amber',
  APPROVED: 'green',
  REJECTED: 'rose',
};

function formatDate(raw: string | null): string {
  if (!raw) return '—';
  return new Date(raw).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function waLink(phone: string, text: string): string {
  const digits = phone.replace(/\D+/g, '');
  const intl = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

const PrivatePhotoCard: React.FC<{
  url: string;
  slot: 1 | 2;
  onZoom: (blobUrl: string) => void;
}> = ({ url, slot, onZoom }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setBlobUrl(null);
    setFailed(false);
    adminLeadsApi
      .fetchPrivatePhotoBlobUrl(url)
      .then((created) => {
        if (!active) {
          URL.revokeObjectURL(created);
          return;
        }
        objectUrl = created;
        setBlobUrl(created);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  if (failed) {
    return (
      <div className="h-40 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-xs text-rose-700">
        Unable to load photo {slot}
      </div>
    );
  }

  if (!blobUrl) {
    return (
      <div className="h-40 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/12 flex items-center justify-center">
        <Loader2 className="w-5 h-5 text-[#4D8B38] animate-spin" />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onZoom(blobUrl)}
      className="group relative rounded-2xl overflow-hidden border border-[#123F27]/15 bg-[#FAF8EF] h-40 w-full cursor-pointer"
    >
      <img
        src={blobUrl}
        alt={`Verification Sample ${slot}`}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-bold">
        Sample {slot} (Private)
      </span>
    </button>
  );
};

export const ProduceListingsPage: React.FC = () => {
  const navigate = useNavigate();
  const tr = useTranslatedList([
    'Produce Listings',
    'Review farmer & mill submissions, inspect private sample photos, and approve or reject listings.',
    'Submitted',
    'Search ref, supplier, crop, phone, district...',
    'All Statuses',
    'All Supplier Types',
    'Clear Filters',
    'Reference',
    'Supplier',
    'Crop / Qty',
    'Location',
    'Status',
    'Date',
    'Action',
    'Review',
    'Loading produce listings...',
    'No produce listings found',
    'New submissions will appear here automatically.',
    'SUBMITTED',
    'UNDER VERIFICATION',
    'APPROVED',
    'REJECTED',
    ...SUPPLIER_TYPE_OPTIONS,
    'Close',
    'Call',
    'WhatsApp',
    'Signed-in user',
    'Visitor (guest)',
    'Supplier & Location',
    'Crop & Stock Specifications',
    'Private Sample Photos (Admin Only)',
    'Rejection Reason',
    'Verification & Follow-up',
    'Rejection Reason (required when rejecting) *',
    'Explain why this listing is rejected...',
    'Follow-up Date',
    'Status Note (optional)',
    'Add Internal Note',
    'Save Verification Update',
    'A rejection reason is required when rejecting a produce listing.',
    'Listing updated successfully.',
    'Internal Notes',
    'No internal notes yet.',
    'Status History',
    'Create catalog listing',
    'Linked to Catalog',
    'Export CSV',
  ]);

  const [items, setItems] = useState<AdminProduceListing[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 15, total: 0, total_pages: 1 });
  const [newCount, setNewCount] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<AdminProduceListing | null>(null);
  const [nextStatus, setNextStatus] = useState<ProduceStatus>('SUBMITTED');
  const [rejectionReason, setRejectionReason] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [zoomPhoto, setZoomPhoto] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [listRes, counts] = await Promise.all([
        adminLeadsApi.listProduceListings({
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          supplier_type: supplierFilter || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          page,
          limit: 15,
        }),
        adminLeadsApi.getCounts(),
      ]);
      setItems(listRes.items);
      setMeta(listRes.meta);
      setNewCount(counts.produce_listings_new);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load produce listings.');
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter, supplierFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadList();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadList]);

  const openDetail = (row: AdminProduceListing) => {
    setSelected(row);
    setNextStatus(row.status);
    setRejectionReason(row.rejection_reason || '');
    setFollowUpDate(row.follow_up_date || '');
    setStatusNote('');
    setInternalNote('');
    setSaveMsg(null);
    setSaveError(null);
  };

  const handleSave = async () => {
    if (!selected) return;
    if (nextStatus === 'REJECTED' && !rejectionReason.trim()) {
      setSaveError(tr('A rejection reason is required when rejecting a produce listing.'));
      return;
    }
    setIsSaving(true);
    setSaveMsg(null);
    setSaveError(null);
    try {
      const updated = await adminLeadsApi.updateProduceListing(selected.id, {
        status: nextStatus !== selected.status ? nextStatus : undefined,
        rejection_reason: nextStatus === 'REJECTED' ? rejectionReason.trim() : undefined,
        follow_up_date: followUpDate || null,
        internal_note: internalNote.trim() || undefined,
        status_note: statusNote.trim() || undefined,
      });
      setSelected(updated);
      setStatusNote('');
      setInternalNote('');
      setSaveMsg(tr('Listing updated successfully.'));
      notifyLeadsUpdated();
      await loadList();
    } catch (err) {
      setSaveError(err instanceof ApiClientError ? err.message : 'Update failed.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    setError(null);
    try {
      await adminLeadsApi.downloadCsv(
        '/admin/produce-listings/export',
        {
          status: statusFilter || undefined,
          supplier_type: supplierFilter || undefined,
          search: search.trim() || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        },
        'dorreach-produce-listings.csv'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const allowedNext = selected
    ? [selected.status, ...PRODUCE_ALLOWED_TRANSITIONS[selected.status]]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {tr('Produce Listings')}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#D9B65D]/30 text-[#123F27] text-xs font-bold">
              {newCount} {tr('Submitted')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#687269] mt-0.5">
            {tr('Review farmer & mill submissions, inspect private sample photos, and approve or reject listings.')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Download className="w-3.5 h-3.5" />}
          isLoading={isExporting}
          onClick={() => void handleExportCsv()}
        >
          {tr('Export CSV')}
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-[#123F27]/12 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="relative md:col-span-3">
          <Search className="w-4 h-4 text-[#687269] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={tr('Search ref, supplier, crop, phone, district...')}
            className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
          />
        </div>

        <select
          value={supplierFilter}
          onChange={(e) => {
            setSupplierFilter(e.target.value);
            setPage(1);
          }}
          className="md:col-span-3 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
        >
          <option value="">{tr('All Supplier Types')}</option>
          {SUPPLIER_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {tr(t)}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="md:col-span-2 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
        >
          <option value="">{tr('All Statuses')}</option>
          {PRODUCE_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {tr(st.replace('_', ' '))}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="md:col-span-2 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="md:col-span-2 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
        />
      </div>

      {(search || statusFilter || supplierFilter || dateFrom || dateTo) && (
        <div className="flex justify-end -mt-3">
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('');
              setSupplierFilter('');
              setDateFrom('');
              setDateTo('');
              setPage(1);
            }}
            className="text-xs font-bold text-[#4D8B38] hover:underline cursor-pointer"
          >
            {tr('Clear Filters')}
          </button>
        </div>
      )}

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={tr('Loading produce listings...')} />
      ) : items.length === 0 ? (
        <EmptyState
          title={tr('No produce listings found')}
          description={tr('New submissions will appear here automatically.')}
        />
      ) : (
        <>
          <Table
            headers={[
              tr('Reference'),
              tr('Supplier'),
              tr('Crop / Qty'),
              tr('Location'),
              tr('Status'),
              tr('Date'),
              tr('Action'),
            ]}
          >
            {items.map((row) => (
              <tr key={row.id} className="hover:bg-[#FAF8EF]/60">
                <td className="px-4 py-3 font-mono text-xs font-bold text-[#123F27] whitespace-nowrap">
                  {row.reference_number}
                </td>
                <td className="px-4 py-3">
                  <div className="font-bold text-[#123F27] text-xs">{row.supplier_name}</div>
                  <div className="text-[11px] text-[#687269]">{tr(row.supplier_type)}</div>
                </td>
                <td className="px-4 py-3 text-xs">
                  <div className="font-semibold text-[#202820]">
                    {row.crop} ({row.variety})
                  </div>
                  <div className="text-[11px] text-[#687269]">
                    {row.quantity} • MOQ {row.moq}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#687269]">
                  {row.district}, {row.state}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={STATUS_TONE[row.status]}>
                    {tr(row.status.replace('_', ' '))}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-[11px] text-[#687269] whitespace-nowrap">
                  {formatDate(row.created_at)}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => openDetail(row)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold hover:bg-[#123F27] hover:text-white transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{tr('Review')}</span>
                  </button>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}

      {/* Verification Detail Modal */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.reference_number} — ${selected.crop}` : ''}
        subtitle={
          selected
            ? `${selected.user_id ? `${tr('Signed-in user')}: ${selected.user_name || ''}` : tr('Visitor (guest)')} • ${formatDate(selected.created_at)}`
            : ''
        }
        maxWidthClass="max-w-4xl"
        footer={
          <Button variant="outline" size="sm" onClick={() => setSelected(null)}>
            {tr('Close')}
          </Button>
        }
      >
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#123F27]/10">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge tone={STATUS_TONE[selected.status]}>
                  {tr(selected.status.replace('_', ' '))}
                </Badge>
                <span className="text-[#687269] font-semibold">{tr(selected.supplier_type)}</span>
                {selected.linked_catalog_code && (
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EAF3DF] text-[#123F27]">
                    {tr('Linked to Catalog')}: {selected.linked_catalog_code}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {selected.status === 'APPROVED' && !selected.linked_catalog_code && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = selected.id;
                      setSelected(null);
                      navigate(`/admin/content/live-catalog?fromProduce=${id}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#123F27] text-white font-bold hover:bg-[#0B301D] cursor-pointer"
                  >
                    <span>{tr('Create catalog listing')}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#D9B65D]" />
                  </button>
                )}
                <a
                  href={`tel:+91${selected.phone}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#123F27]/20 font-bold text-[#123F27] hover:bg-[#EAF3DF]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#4D8B38]" />
                  <span>{tr('Call')} +91 {selected.phone}</span>
                </a>
                <a
                  href={waLink(
                    selected.phone,
                    `Hello ${selected.supplier_name}, regarding your DorReach produce listing ${selected.reference_number} (${selected.crop}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1E8E4E] text-white font-bold hover:bg-[#17733E]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{tr('WhatsApp')}</span>
                </a>
              </div>
            </div>

            {selected.status === 'REJECTED' && selected.rejection_reason && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                <div>
                  <div className="font-bold">{tr('Rejection Reason')}</div>
                  <p className="mt-0.5">{selected.rejection_reason}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-1.5">
                <div className="font-bold text-[#4D8B38] uppercase tracking-wider text-[11px]">
                  {tr('Supplier & Location')}
                </div>
                <div><strong>Supplier Name:</strong> {selected.supplier_name}</div>
                {selected.contact_person && (
                  <div><strong>Contact Person:</strong> {selected.contact_person}</div>
                )}
                <div><strong>Supplier Type:</strong> {tr(selected.supplier_type)}</div>
                <div><strong>Phone:</strong> +91 {selected.phone}</div>
                <div>
                  <strong>Location:</strong> {selected.village || '—'}, {selected.mandal || '—'},{' '}
                  {selected.district}, {selected.state}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-1.5">
                <div className="font-bold text-[#4D8B38] uppercase tracking-wider text-[11px]">
                  {tr('Crop & Stock Specifications')}
                </div>
                <div><strong>Crop / Variety:</strong> {selected.crop} ({selected.variety})</div>
                <div><strong>Stock Status:</strong> {selected.stock_status}</div>
                {selected.availability_date && (
                  <div><strong>Availability Date:</strong> {selected.availability_date}</div>
                )}
                <div><strong>Total Qty:</strong> {selected.quantity} • <strong>MOQ:</strong> {selected.moq}</div>
                <div><strong>Bag / Crate Size:</strong> {selected.bag_size || '—'}</div>
                <div><strong>Moisture:</strong> {selected.moisture}</div>
                {selected.broken_or_kernel && (
                  <div><strong>Broken / Kernel:</strong> {selected.broken_or_kernel}</div>
                )}
                {selected.processing_details && (
                  <div><strong>Processing:</strong> {selected.processing_details}</div>
                )}
                {selected.follow_up_date && (
                  <div className="inline-flex items-center gap-1 text-[#123F27] font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-[#4D8B38]" />
                    <span>Follow-up: {selected.follow_up_date}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Private Verification Photos */}
            <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-3">
              <div className="font-bold text-[#4D8B38] uppercase tracking-wider text-[11px]">
                {tr('Private Sample Photos (Admin Only)')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selected.photos.map((photo) => (
                  <PrivatePhotoCard
                    key={photo.file_id}
                    url={photo.url}
                    slot={photo.slot}
                    onZoom={(blobUrl) => setZoomPhoto(blobUrl)}
                  />
                ))}
              </div>
            </div>

            {/* Verification Controls */}
            <div className="bg-[#EAF3DF]/55 rounded-2xl p-4 border border-[#4D8B38]/20 space-y-3">
              <div className="font-bold text-[#123F27] uppercase tracking-wider text-[11px]">
                {tr('Verification & Follow-up')}
              </div>
              {saveError && <ErrorBanner message={saveError} />}
              {saveMsg && (
                <div className="p-2.5 rounded-xl bg-white text-[#123F27] font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4D8B38]" />
                  <span>{saveMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#123F27]">{tr('Status')}</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ProduceStatus)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 font-semibold"
                  >
                    {allowedNext.map((st) => (
                      <option key={st} value={st}>
                        {tr(st.replace('_', ' '))}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#123F27]">{tr('Follow-up Date')}</label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15"
                  />
                </div>
              </div>

              {nextStatus === 'REJECTED' && selected.status !== 'REJECTED' && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-rose-700">
                    {tr('Rejection Reason (required when rejecting) *')}
                  </label>
                  <textarea
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder={tr('Explain why this listing is rejected...')}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-rose-300"
                  />
                </div>
              )}

              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder={tr('Status Note (optional)')}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15"
              />
              <textarea
                rows={2}
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                placeholder={tr('Add Internal Note')}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15"
              />
              <Button size="sm" isLoading={isSaving} onClick={() => void handleSave()}>
                {tr('Save Verification Update')}
              </Button>
            </div>

            {/* Notes & Status History */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-2">
                <div className="font-bold text-[#123F27] uppercase tracking-wider text-[11px]">
                  {tr('Internal Notes')}
                </div>
                {selected.internal_notes.length === 0 ? (
                  <p className="text-[#687269]">{tr('No internal notes yet.')}</p>
                ) : (
                  <div className="space-y-2">
                    {[...selected.internal_notes].reverse().map((n, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-[#FAF8EF] space-y-0.5">
                        <p className="text-[#202820]">{n.note}</p>
                        <div className="text-[10px] text-[#687269]">
                          {n.author_name || 'Admin'} • {formatDate(n.timestamp)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-2">
                <div className="font-bold text-[#123F27] uppercase tracking-wider text-[11px] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#4D8B38]" />
                  <span>{tr('Status History')}</span>
                </div>
                <div className="space-y-2 border-l-2 border-[#EAF3DF] pl-3">
                  {[...selected.status_history].reverse().map((h, i) => (
                    <div key={i} className="space-y-0.5">
                      <div className="font-bold text-[#123F27]">{tr(h.status.replace('_', ' '))}</div>
                      {h.note && <div className="text-[#202820]">{h.note}</div>}
                      <div className="text-[10px] text-[#687269]">
                        {h.actor_name || 'Visitor'} ({h.actor_role || 'visitor'}) • {formatDate(h.timestamp)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Photo Zoom Lightbox */}
      {zoomPhoto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] h-dvh bg-black/85 flex items-center justify-center p-4"
            onClick={() => setZoomPhoto(null)}
          >
            <button
              type="button"
              onClick={() => setZoomPhoto(null)}
              aria-label="Close zoomed photo"
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white text-[#123F27] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={zoomPhoto}
              alt="Zoomed verification photo"
              className="max-w-full max-h-[85dvh] rounded-2xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.body
        )}
    </div>
  );
};
