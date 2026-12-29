import React, { useEffect, useState } from 'react';
import { MapPin, Plus, Pencil, Trash2, Check } from 'lucide-react';
import { profileApi } from '../api';
import type { AddressPayload, UserAddress } from '../types';
import { ApiClientError } from '../../../shared/types/api';
import { Badge, Button, EmptyState, ErrorBanner, Loader, Modal } from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

const EMPTY_ADDR: AddressPayload = {
  label: 'Home',
  recipient_name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: 'Telangana',
  pincode: '',
  landmark: '',
  is_default: false,
};

export const AddressesPage: React.FC = () => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Near',
    'Phone:',
    'Label (Home/Office)',
    'Recipient Name',
    '10-digit Mobile',
    '6-digit PIN code',
    'Address Line 1',
    'Area / Line 2',
    'Landmark',
    'City',
    'State',
    'Set as default',
    'Edit address',
    'Delete address',
  ]);
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserAddress | null>(null);
  const [form, setForm] = useState<AddressPayload>(EMPTY_ADDR);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      setAddresses(await profileApi.listAddresses());
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load addresses.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_ADDR);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (addr: UserAddress) => {
    setEditing(addr);
    setForm({
      label: addr.label,
      recipient_name: addr.recipient_name,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || '',
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      landmark: addr.landmark || '',
      is_default: addr.is_default,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSaving(true);
    try {
      const payload: AddressPayload = {
        ...form,
        line2: form.line2?.trim() || null,
        landmark: form.landmark?.trim() || null,
      };
      if (editing) {
        await profileApi.updateAddress(editing.id, payload);
      } else {
        await profileApi.createAddress(payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not save address.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await profileApi.deleteAddress(id);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete address.');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await profileApi.setDefaultAddress(id);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update default address.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
            {t('account.addresses')}
          </h1>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openAdd}>
          {t('account.addAddress')}
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={t('common.loading')} />
      ) : addresses.length === 0 ? (
        <EmptyState
          title={t('account.noAddresses')}
          icon={<MapPin className="w-6 h-6" />}
          action={<Button size="sm" onClick={openAdd}>{t('account.addAddress')}</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="bg-white rounded-3xl border border-[#123F27]/12 p-5 flex flex-col justify-between gap-4 shadow-2xs"
            >
              <div className="space-y-1 text-xs sm:text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#123F27]">{addr.label}</span>
                  {addr.is_default && <Badge tone="green">{t('account.defaultBadge')}</Badge>}
                </div>
                <div className="font-semibold text-[#202820]">{addr.recipient_name}</div>
                <div className="text-[#687269]">
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ''}
                </div>
                {addr.landmark && <div className="text-[#687269]">{tr('Near')} {addr.landmark}</div>}
                <div className="text-[#687269]">
                  {addr.city}, {addr.state} — {addr.pincode}
                </div>
                <div className="text-[#687269]">{tr('Phone:')} {addr.phone}</div>
              </div>

              <div className="pt-3 border-t border-[#123F27]/8 flex flex-wrap items-center justify-between gap-2">
                {!addr.is_default ? (
                  <button
                    type="button"
                    onClick={() => void handleSetDefault(addr.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#4D8B38] hover:underline cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{t('account.setDefault')}</span>
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(addr)}
                    aria-label={tr('Edit address')}
                    className="p-2 rounded-lg text-[#123F27] hover:bg-[#EAF3DF] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(addr.id)}
                    aria-label={tr('Delete address')}
                    className="p-2 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('account.editAddress') : t('account.addAddress')}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button size="sm" type="submit" form="profile-addr-form" isLoading={isSaving}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form id="profile-addr-form" onSubmit={handleSubmit} className="space-y-3.5">
          {formError && <ErrorBanner message={formError} />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder={tr('Label (Home/Office)')}
              value={form.label}
              onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
            <input
              type="text"
              required
              placeholder={tr('Recipient Name')}
              value={form.recipient_name}
              onChange={(e) => setForm((p) => ({ ...p, recipient_name: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
            <input
              type="tel"
              required
              placeholder={tr('10-digit Mobile')}
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
            <input
              type="text"
              required
              maxLength={6}
              placeholder={tr('6-digit PIN code')}
              value={form.pincode}
              onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
          </div>
          <input
            type="text"
            required
            placeholder={tr('Address Line 1')}
            value={form.line1}
            onChange={(e) => setForm((p) => ({ ...p, line1: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder={tr('Area / Line 2')}
              value={form.line2 || ''}
              onChange={(e) => setForm((p) => ({ ...p, line2: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
            <input
              type="text"
              placeholder={tr('Landmark')}
              value={form.landmark || ''}
              onChange={(e) => setForm((p) => ({ ...p, landmark: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
            <input
              type="text"
              required
              placeholder={tr('City')}
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
            <input
              type="text"
              required
              placeholder={tr('State')}
              value={form.state}
              onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-white border border-[#123F27]/15 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27]">
            <input
              type="checkbox"
              checked={Boolean(form.is_default)}
              onChange={(e) => setForm((p) => ({ ...p, is_default: e.target.checked }))}
              className="accent-[#123F27]"
            />
            <span>{tr('Set as default')}</span>
          </label>
        </form>
      </Modal>
    </div>
  );
};
