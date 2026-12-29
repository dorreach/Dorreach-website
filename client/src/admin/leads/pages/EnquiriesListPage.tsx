import React, { useCallback, useEffect, useState } from 'react';
import { Phone, MessageCircle, Search, Eye, CheckCircle2, Calendar, Clock, Download } from 'lucide-react';
import { adminLeadsApi } from '../api';
import {
  LEAD_ALLOWED_TRANSITIONS,
  LEAD_STATUS_OPTIONS,
  notifyLeadsUpdated,
  type AdminEnquiry,
  type EnquirySource,
  type LeadStatus,
} from '../types';
import { LeadStatusBadge } from '../components/LeadStatusBadge';
import { ApiClientError, type PaginationMeta } from '../../../shared/types/api';
import {
  Button,
  EmptyState,
  ErrorBanner,
  Loader,
  Modal,
  Pagination,
  Table,
} from '../../../shared/components';
import { useTranslatedList } from '../../../i18n';

interface EnquiriesListPageProps {
  source: EnquirySource;
}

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

export const EnquiriesListPage: React.FC<EnquiriesListPageProps> = ({ source }) => {
  const isCatalog = source === 'catalog';
  const tr = useTranslatedList([
    'Catalog Enquiries',
    'Buyer Enquiries',
    'Bulk quote requests submitted directly from Live Catalog listings.',
    'Bulk quote requests submitted directly through the Buyer Inquiry page.',
    'New',
    'Search ref, buyer, business, phone, city...',
    'All Statuses',
    'From date',
    'To date',
    'Reference',
    'Buyer / Business',
    'Listing',
    'Products / Qty',
    'Phone',
    'Status',
    'Date',
    'Action',
    'Open',
    'No enquiries found',
    'New submissions will appear here automatically.',
    'Loading enquiries...',
    'Signed-in user',
    'Visitor (guest)',
    'Call',
    'WhatsApp',
    'Buyer Details',
    'Delivery & Requirement',
    'Additional Requirements',
    'Update Status & Follow-up',
    'Follow-up Date',
    'Status Note (optional)',
    'Add Internal Note',
    'Save Update',
    'Close',
    'Internal Notes',
    'No internal notes yet.',
    'Status History',
    'Lead updated successfully.',
    'NEW',
    'CONTACTED',
    'IN PROGRESS',
    'CONVERTED',
    'CLOSED',
    'Clear Filters',
    'Export CSV',
  ]);

  const [items, setItems] = useState<AdminEnquiry[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 15, total: 0, total_pages: 1 });
  const [newCount, setNewCount] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<AdminEnquiry | null>(null);
  const [nextStatus, setNextStatus] = useState<LeadStatus>('NEW');
  const [followUpDate, setFollowUpDate] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [listRes, counts] = await Promise.all([
        adminLeadsApi.listEnquiries(source, {
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          page,
          limit: 15,
        }),
        adminLeadsApi.getCounts(),
      ]);
      setItems(listRes.items);
      setMeta(listRes.meta);
      setNewCount(isCatalog ? counts.catalog_enquiries_new : counts.buyer_enquiries_new);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load enquiries.');
    } finally {
      setIsLoading(false);
    }
  }, [source, isCatalog, search, statusFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    setPage(1);
  }, [source]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadList();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadList]);

  const openDetail = (row: AdminEnquiry) => {
    setSelected(row);
    setNextStatus(row.status);
    setFollowUpDate(row.follow_up_date || '');
    setStatusNote('');
    setInternalNote('');
    setSaveMsg(null);
    setSaveError(null);
  };

  const handleSaveUpdate = async () => {
    if (!selected) return;
    setIsSaving(true);
    setSaveMsg(null);
    setSaveError(null);
    try {
      const updated = await adminLeadsApi.updateEnquiry(selected.id, {
        status: nextStatus !== selected.status ? nextStatus : undefined,
        follow_up_date: followUpDate || null,
        internal_note: internalNote.trim() || undefined,
        status_note: statusNote.trim() || undefined,
      });
      setSelected(updated);
      setStatusNote('');
      setInternalNote('');
      setSaveMsg(tr('Lead updated successfully.'));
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
        '/admin/enquiries/export',
        {
          source,
          status: statusFilter || undefined,
          search: search.trim() || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        },
        isCatalog ? 'dorreach-catalog-enquiries.csv' : 'dorreach-buyer-enquiries.csv'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const allowedNext = selected ? [selected.status, ...LEAD_ALLOWED_TRANSITIONS[selected.status]] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {isCatalog ? tr('Catalog Enquiries') : tr('Buyer Enquiries')}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#D9B65D]/30 text-[#123F27] text-xs font-bold">
              {newCount} {tr('New')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#687269] mt-0.5">
            {isCatalog
              ? tr('Bulk quote requests submitted directly from Live Catalog listings.')
              : tr('Bulk quote requests submitted directly through the Buyer Inquiry page.')}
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
        <div className="relative md:col-span-4">
          <Search className="w-4 h-4 text-[#687269] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={tr('Search ref, buyer, business, phone, city...')}
            className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="md:col-span-2 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
        >
          <option value="">{tr('All Statuses')}</option>
          {LEAD_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {tr(st.replace('_', ' '))}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label={tr('From date')}
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="md:col-span-2 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
        />

        <input
          type="date"
          aria-label={tr('To date')}
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="md:col-span-2 px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
        />

        <div className="md:col-span-2 flex justify-end">
          {(search || statusFilter || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
              className="px-3 py-2 text-xs font-bold text-[#4D8B38] hover:underline cursor-pointer"
            >
              {tr('Clear Filters')}
            </button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={tr('Loading enquiries...')} />
      ) : items.length === 0 ? (
        <EmptyState
          title={tr('No enquiries found')}
          description={tr('New submissions will appear here automatically.')}
        />
      ) : (
        <>
          <Table
            headers={[
              tr('Reference'),
              tr('Buyer / Business'),
              ...(isCatalog ? [tr('Listing')] : []),
              tr('Products / Qty'),
              tr('Phone'),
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
                  <div className="font-bold text-[#123F27] text-xs">{row.buyer_name}</div>
                  <div className="text-[11px] text-[#687269]">{row.business_name}</div>
                </td>
                {isCatalog && (
                  <td className="px-4 py-3 font-mono text-xs text-[#4D8B38] font-bold">
                    {row.listing_code || '—'}
                  </td>
                )}
                <td className="px-4 py-3 text-xs">
                  <div className="font-semibold text-[#202820] line-clamp-1 max-w-[220px]">
                    {row.required_products}
                  </div>
                  <div className="text-[11px] text-[#687269]">{row.required_quantity}</div>
                </td>
                <td className="px-4 py-3 text-xs font-mono whitespace-nowrap">
                  <a href={`tel:+91${row.phone}`} className="text-[#123F27] hover:underline">
                    +91 {row.phone}
                  </a>
                </td>
                <td className="px-4 py-3">
                  <LeadStatusBadge status={row.status} />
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
                    <span>{tr('Open')}</span>
                  </button>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}

      {/* Detail & Tracking Modal */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.reference_number} — ${selected.business_name}` : ''}
        subtitle={
          selected
            ? `${selected.user_id ? `${tr('Signed-in user')}: ${selected.user_name || ''}` : tr('Visitor (guest)')} • ${formatDate(selected.created_at)}`
            : ''
        }
        maxWidthClass="max-w-3xl"
        footer={
          <Button variant="outline" size="sm" onClick={() => setSelected(null)}>
            {tr('Close')}
          </Button>
        }
      >
        {selected && (
          <div className="space-y-5 text-xs sm:text-sm">
            {/* Quick contact bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#123F27]/10">
              <LeadStatusBadge status={selected.status} />
              <div className="flex flex-wrap gap-2">
                <a
                  href={`tel:+91${selected.phone}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#123F27]/20 text-xs font-bold text-[#123F27] hover:bg-[#EAF3DF]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#4D8B38]" />
                  <span>{tr('Call')} +91 {selected.phone}</span>
                </a>
                <a
                  href={waLink(
                    selected.phone,
                    `Hello ${selected.buyer_name}, regarding your DorReach enquiry ${selected.reference_number} (${selected.required_products}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1E8E4E] text-white text-xs font-bold hover:bg-[#17733E]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{tr('WhatsApp')}</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-1.5 text-xs">
                <div className="font-bold text-[#4D8B38] uppercase tracking-wider text-[11px]">
                  {tr('Buyer Details')}
                </div>
                <div><strong>Name:</strong> {selected.buyer_name}</div>
                <div><strong>Business:</strong> {selected.business_name}</div>
                <div><strong>Type:</strong> {selected.buyer_type}</div>
                <div><strong>Phone:</strong> +91 {selected.phone}</div>
                {selected.listing_code && (
                  <div>
                    <strong>Listing:</strong>{' '}
                    <span className="font-mono font-bold text-[#123F27]">{selected.listing_code}</span>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-1.5 text-xs">
                <div className="font-bold text-[#4D8B38] uppercase tracking-wider text-[11px]">
                  {tr('Delivery & Requirement')}
                </div>
                <div><strong>Products:</strong> {selected.required_products}</div>
                <div><strong>Quantity:</strong> {selected.required_quantity}</div>
                <div><strong>Timeline:</strong> {selected.delivery_timeline}</div>
                <div><strong>Location:</strong> {selected.delivery_city} ({selected.pin_code})</div>
                {selected.follow_up_date && (
                  <div className="inline-flex items-center gap-1 text-[#123F27] font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-[#4D8B38]" />
                    <span>Follow-up: {selected.follow_up_date}</span>
                  </div>
                )}
              </div>
            </div>

            {selected.additional_requirements && (
              <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 text-xs space-y-1">
                <div className="font-bold text-[#4D8B38] uppercase tracking-wider text-[11px]">
                  {tr('Additional Requirements')}
                </div>
                <p className="text-[#202820] whitespace-pre-line">{selected.additional_requirements}</p>
              </div>
            )}

            {/* Admin Update Controls */}
            <div className="bg-[#EAF3DF]/55 rounded-2xl p-4 border border-[#4D8B38]/20 space-y-3">
              <div className="font-bold text-[#123F27] text-xs uppercase tracking-wider">
                {tr('Update Status & Follow-up')}
              </div>
              {saveError && <ErrorBanner message={saveError} />}
              {saveMsg && (
                <div className="p-2.5 rounded-xl bg-white text-[#123F27] text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4D8B38]" />
                  <span>{saveMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#123F27]">{tr('Status')}</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as LeadStatus)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-xs font-semibold"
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
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-xs"
                  />
                </div>
              </div>

              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder={tr('Status Note (optional)')}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-xs"
              />
              <textarea
                rows={2}
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                placeholder={tr('Add Internal Note')}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-xs"
              />
              <Button size="sm" isLoading={isSaving} onClick={() => void handleSaveUpdate()}>
                {tr('Save Update')}
              </Button>
            </div>

            {/* Notes & Status History */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-2 text-xs">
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

              <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-2 text-xs">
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
    </div>
  );
};
