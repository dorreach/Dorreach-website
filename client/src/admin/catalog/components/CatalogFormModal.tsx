import React, { useEffect, useState } from 'react';
import { Upload, CheckCircle2 } from 'lucide-react';
import { catalogCmsApi } from '../api';
import {
  CATALOG_AVAILABILITY_OPTIONS,
  CATALOG_CATEGORY_OPTIONS,
  CATALOG_QUALITY_OPTIONS,
  CATALOG_READINESS_OPTIONS,
  CATALOG_SUPPLIER_TYPES,
  type CatalogListing,
  type CatalogPhotoItem,
  type CatalogSpecBlock,
} from '../types';
import type { AdminProduceListing } from '../../leads/types';
import { resolveMediaUrl } from '../../../shared/api/http';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner, Modal } from '../../../shared/components';

interface CatalogFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing: CatalogListing | null;
  prefillFromProduce: AdminProduceListing | null;
}

const EMPTY_SPEC: CatalogSpecBlock = {
  title: '',
  variety_label: '',
  summary: '',
  quality_note: '',
  processing_note: '',
};

const EMPTY_PHOTO: CatalogPhotoItem = {
  url: '',
  caption: '',
  verification_note: '',
};

function guessCategory(crop: string): string {
  const lower = crop.toLowerCase();
  if (lower.includes('rice') || lower.includes('paddy')) return 'Rice';
  if (lower.includes('tomato')) return 'Tomatoes';
  if (lower.includes('groundnut') || lower.includes('peanut')) return 'Groundnut';
  if (lower.includes('chilli') || lower.includes('turmeric') || lower.includes('spice')) return 'Spices';
  if (lower.includes('dal') || lower.includes('pulse') || lower.includes('gram')) return 'Pulses';
  if (lower.includes('mango') || lower.includes('fruit') || lower.includes('citrus')) return 'Fruits';
  return 'Vegetables';
}

export const CatalogFormModal: React.FC<CatalogFormModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  editing,
  prefillFromProduce,
}) => {
  const [availability, setAvailability] = useState('Fresh Stock');
  const [readinessStatus, setReadinessStatus] = useState('Ready for Dispatch');
  const [supplierType, setSupplierType] = useState('Individual Farmer');
  const [cropCategory, setCropCategory] = useState('Rice');
  const [cropName, setCropName] = useState('');
  const [variety, setVariety] = useState('');
  const [businessUse, setBusinessUse] = useState('Hotels, Retailers & Bulk Supply');
  const [qualityProcessing, setQualityProcessing] = useState('Farm Graded');
  const [moisturePercent, setMoisturePercent] = useState('');
  const [brokenOrKernel, setBrokenOrKernel] = useState('');
  const [bagSize, setBagSize] = useState('50 kg PP Bag');
  const [totalQuantity, setTotalQuantity] = useState('');
  const [moq, setMoq] = useState('');
  const [village, setVillage] = useState('');
  const [mandal, setMandal] = useState('');
  const [district, setDistrict] = useState('');
  const [stateVal, setStateVal] = useState('Telangana');
  const [harvestWindow, setHarvestWindow] = useState('');
  const [active, setActive] = useState(true);
  const [copySourcePhotos, setCopySourcePhotos] = useState(false);

  const [photo1, setPhoto1] = useState<CatalogPhotoItem>({ ...EMPTY_PHOTO });
  const [photo2, setPhoto2] = useState<CatalogPhotoItem>({ ...EMPTY_PHOTO });
  const [enSpec, setEnSpec] = useState<CatalogSpecBlock>({ ...EMPTY_SPEC });

  const [uploadingSlot, setUploadingSlot] = useState<1 | 2 | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editing) {
      setAvailability(editing.availability);
      setReadinessStatus(editing.readiness_status);
      setSupplierType(editing.supplier_type);
      setCropCategory(editing.crop_category);
      setCropName(editing.crop_name);
      setVariety(editing.variety);
      setBusinessUse(editing.business_use);
      setQualityProcessing(editing.quality_processing);
      setMoisturePercent(editing.moisture_percent);
      setBrokenOrKernel(editing.broken_or_kernel_count);
      setBagSize(editing.bag_size);
      setTotalQuantity(editing.total_quantity);
      setMoq(editing.moq);
      setVillage(editing.village);
      setMandal(editing.mandal);
      setDistrict(editing.district);
      setStateVal(editing.state);
      setHarvestWindow(editing.harvest_window);
      setActive(editing.active ?? true);
      setCopySourcePhotos(false);
      setPhoto1(editing.photos[0] ? { ...editing.photos[0] } : { ...EMPTY_PHOTO });
      setPhoto2(editing.photos[1] ? { ...editing.photos[1] } : { ...EMPTY_PHOTO });
      setEnSpec(editing.translations.en ? { ...editing.translations.en } : { ...EMPTY_SPEC });
    } else if (prefillFromProduce) {
      const isUpcoming = prefillFromProduce.stock_status.toLowerCase().includes('upcoming');
      setAvailability(isUpcoming ? 'Upcoming Harvest' : 'Fresh Stock');
      setReadinessStatus(isUpcoming ? 'Harvesting This Week' : 'Ready for Dispatch');
      setSupplierType(prefillFromProduce.supplier_type);
      setCropCategory(guessCategory(prefillFromProduce.crop));
      setCropName(prefillFromProduce.crop);
      setVariety(prefillFromProduce.variety);
      setBusinessUse('Hotels, Retailers & Bulk Supply');
      setQualityProcessing('Farm Graded');
      setMoisturePercent(prefillFromProduce.moisture);
      setBrokenOrKernel(prefillFromProduce.broken_or_kernel || '');
      setBagSize(prefillFromProduce.bag_size || '50 kg PP Bag');
      setTotalQuantity(prefillFromProduce.quantity);
      setMoq(prefillFromProduce.moq);
      setVillage(prefillFromProduce.village || '');
      setMandal(prefillFromProduce.mandal || '');
      setDistrict(prefillFromProduce.district);
      setStateVal(prefillFromProduce.state);
      setHarvestWindow(
        prefillFromProduce.availability_date
          ? `Available from ${prefillFromProduce.availability_date}`
          : 'Ready for Dispatch'
      );
      setActive(false); // Never publish automatically — let admin review & toggle Shown
      setCopySourcePhotos(true);
      setPhoto1({
        url: '',
        caption: `${prefillFromProduce.crop} Sample 1`,
        verification_note: `Verified moisture: ${prefillFromProduce.moisture}.`,
      });
      setPhoto2({
        url: '',
        caption: `${prefillFromProduce.crop} Lot Overview`,
        verification_note: prefillFromProduce.processing_details || 'Verified prior to catalog publish.',
      });
      setEnSpec({
        title: `${prefillFromProduce.crop} (${prefillFromProduce.variety})`,
        variety_label: prefillFromProduce.stock_status,
        summary: `${prefillFromProduce.crop} sourced from ${prefillFromProduce.district}, ${prefillFromProduce.state}.`,
        quality_note: `${prefillFromProduce.moisture} • ${prefillFromProduce.broken_or_kernel || 'Graded'}`,
        processing_note: prefillFromProduce.processing_details || 'Farm Graded',
      });
    } else {
      setAvailability('Fresh Stock');
      setReadinessStatus('Ready for Dispatch');
      setSupplierType('Individual Farmer');
      setCropCategory('Rice');
      setCropName('');
      setVariety('');
      setBusinessUse('Hotels, Retailers & Bulk Supply');
      setQualityProcessing('Farm Graded');
      setMoisturePercent('');
      setBrokenOrKernel('');
      setBagSize('50 kg PP Bag');
      setTotalQuantity('');
      setMoq('');
      setVillage('');
      setMandal('');
      setDistrict('');
      setStateVal('Telangana');
      setHarvestWindow('Ready for Dispatch');
      setActive(true);
      setCopySourcePhotos(false);
      setPhoto1({ ...EMPTY_PHOTO });
      setPhoto2({ ...EMPTY_PHOTO });
      setEnSpec({ ...EMPTY_SPEC });
    }
  }, [isOpen, editing, prefillFromProduce]);

  const handleUploadPhoto = async (slot: 1 | 2, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingSlot(slot);
    setError(null);
    try {
      const url = await catalogCmsApi.uploadPhoto(file);
      if (slot === 1) {
        setPhoto1((p) => ({ ...p, url }));
      } else {
        setPhoto2((p) => ({ ...p, url }));
      }
      if (prefillFromProduce) setCopySourcePhotos(false);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cropName.trim() || !variety.trim() || !district.trim() || !stateVal.trim()) {
      setError('Crop name, variety, district, and state are required.');
      return;
    }
    if (!enSpec.title.trim() || !enSpec.summary.trim()) {
      setError('English card title and summary are required.');
      return;
    }
    if (!copySourcePhotos && (!photo1.url.trim() || !photo2.url.trim())) {
      setError('Please upload both Sample Photo 1 and Sample Photo 2.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const photosToSend: CatalogPhotoItem[] = [
        {
          url: photo1.url.trim() || '/uploads/catalog/placeholder.jpg',
          caption: photo1.caption.trim(),
          verification_note: photo1.verification_note.trim(),
        },
        {
          url: photo2.url.trim() || '/uploads/catalog/placeholder.jpg',
          caption: photo2.caption.trim(),
          verification_note: photo2.verification_note.trim(),
        },
      ];

      const payload = {
        active,
        availability,
        readiness_status: readinessStatus,
        supplier_type: supplierType,
        crop_category: cropCategory,
        crop_name: cropName.trim(),
        variety: variety.trim(),
        business_use: businessUse.trim(),
        quality_processing: qualityProcessing,
        moisture_percent: moisturePercent.trim(),
        broken_or_kernel_count: brokenOrKernel.trim(),
        bag_size: bagSize.trim(),
        total_quantity: totalQuantity.trim(),
        moq: moq.trim(),
        village: village.trim(),
        mandal: mandal.trim(),
        district: district.trim(),
        state: stateVal.trim(),
        harvest_window: harvestWindow.trim(),
        photos: copySourcePhotos ? [
          { url: 'https://placeholder.local/1.jpg', caption: photo1.caption.trim(), verification_note: photo1.verification_note.trim() },
          { url: 'https://placeholder.local/2.jpg', caption: photo2.caption.trim(), verification_note: photo2.verification_note.trim() },
        ] : photosToSend,
        translations: {
          en: {
            title: enSpec.title.trim(),
            variety_label: enSpec.variety_label.trim(),
            summary: enSpec.summary.trim(),
            quality_note: enSpec.quality_note.trim(),
            processing_note: enSpec.processing_note.trim(),
          },
        },
      };

      if (editing) {
        await catalogCmsApi.update(editing.id, payload);
      } else {
        await catalogCmsApi.create({
          ...payload,
          source_produce_listing_id: prefillFromProduce?.id || undefined,
          copy_source_photos: Boolean(prefillFromProduce && copySourcePhotos),
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save catalog listing.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        editing
          ? `Edit Catalog Listing: ${editing.listing_code}`
          : prefillFromProduce
            ? `Create Catalog Listing from ${prefillFromProduce.reference_number}`
            : 'Add Catalog Listing'
      }
      subtitle="Farmer phone numbers and personal details are never copied or shown on the public Live Catalog."
      maxWidthClass="max-w-4xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            type="submit"
            form="admin-catalog-form"
            isLoading={isSaving}
            disabled={uploadingSlot !== null}
          >
            {editing ? 'Save Changes' : 'Create Listing'}
          </Button>
        </>
      }
    >
      <form id="admin-catalog-form" onSubmit={handleSubmit} className="space-y-5 text-xs">
        {error && <ErrorBanner message={error} />}

        {prefillFromProduce && copySourcePhotos && (
          <div className="p-3 rounded-2xl bg-[#EAF3DF] border border-[#4D8B38]/30 text-[#123F27] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#4D8B38] shrink-0" />
            <span>
              Both verified private photos from <strong>{prefillFromProduce.reference_number}</strong> will be copied securely to public catalog storage on save.
            </span>
          </div>
        )}

        <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Availability *</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            >
              {CATALOG_AVAILABILITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Readiness *</label>
            <select
              value={readinessStatus}
              onChange={(e) => setReadinessStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            >
              {CATALOG_READINESS_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Crop Category *</label>
            <select
              value={cropCategory}
              onChange={(e) => setCropCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            >
              {CATALOG_CATEGORY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Supplier Type *</label>
            <select
              value={supplierType}
              onChange={(e) => setSupplierType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            >
              {CATALOG_SUPPLIER_TYPES.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Quality / Processing *</label>
            <select
              value={qualityProcessing}
              onChange={(e) => setQualityProcessing(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            >
              {CATALOG_QUALITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 font-bold text-[#123F27] cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="accent-[#123F27] w-4 h-4"
              />
              <span>Visible on Public Live Catalog</span>
            </label>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Crop Name *</label>
            <input
              type="text"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Variety *</label>
            <input
              type="text"
              value={variety}
              onChange={(e) => setVariety(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Business Use *</label>
            <input
              type="text"
              value={businessUse}
              onChange={(e) => setBusinessUse(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Harvest Window</label>
            <input
              type="text"
              value={harvestWindow}
              onChange={(e) => setHarvestWindow(e.target.value)}
              placeholder="Ready for Immediate Dispatch"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Moisture *</label>
            <input
              type="text"
              value={moisturePercent}
              onChange={(e) => setMoisturePercent(e.target.value)}
              placeholder="12.4%"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Broken / Kernel Count</label>
            <input
              type="text"
              value={brokenOrKernel}
              onChange={(e) => setBrokenOrKernel(e.target.value)}
              placeholder="Under 3% Broken"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Bag / Crate Size *</label>
            <input
              type="text"
              value={bagSize}
              onChange={(e) => setBagSize(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">Total Quantity *</label>
            <input
              type="text"
              value={totalQuantity}
              onChange={(e) => setTotalQuantity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">MOQ *</label>
            <input
              type="text"
              value={moq}
              onChange={(e) => setMoq(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold text-[#123F27] mb-1">Village</label>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
              />
            </div>
            <div>
              <label className="block font-bold text-[#123F27] mb-1">Mandal</label>
              <input
                type="text"
                value={mandal}
                onChange={(e) => setMandal(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">District *</label>
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <div>
            <label className="block font-bold text-[#123F27] mb-1">State *</label>
            <input
              type="text"
              value={stateVal}
              onChange={(e) => setStateVal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
        </div>

        {/* English Spec Card */}
        <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-3">
          <h3 className="font-bold text-[#4D8B38] uppercase tracking-wider text-[11px]">
            Public Card Summary (English — other languages translate automatically)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Card Title *"
              value={enSpec.title}
              onChange={(e) => setEnSpec((p) => ({ ...p, title: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
            <input
              type="text"
              placeholder="Variety Badge Label"
              value={enSpec.variety_label}
              onChange={(e) => setEnSpec((p) => ({ ...p, variety_label: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Summary description *"
            value={enSpec.summary}
            onChange={(e) => setEnSpec((p) => ({ ...p, summary: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Quality note (e.g. 12.4% moisture • <3% broken)"
              value={enSpec.quality_note}
              onChange={(e) => setEnSpec((p) => ({ ...p, quality_note: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
            <input
              type="text"
              placeholder="Processing note"
              value={enSpec.processing_note}
              onChange={(e) => setEnSpec((p) => ({ ...p, processing_note: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15"
            />
          </div>
        </div>

        {/* Two Sample Photos */}
        <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-[#4D8B38] uppercase tracking-wider text-[11px]">
              Two Sample Photos (Public on Live Catalog)
            </h3>
            {prefillFromProduce && (
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#123F27] cursor-pointer">
                <input
                  type="checkbox"
                  checked={copySourcePhotos}
                  onChange={(e) => setCopySourcePhotos(e.target.checked)}
                  className="accent-[#123F27]"
                />
                <span>Use verified photos from produce listing</span>
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {([1, 2] as const).map((slot) => {
              const photo = slot === 1 ? photo1 : photo2;
              const setPhoto = slot === 1 ? setPhoto1 : setPhoto2;
              return (
                <div key={slot} className="p-3 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/12 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#123F27]">Sample Photo {slot}</span>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#123F27]/15 text-[11px] font-bold text-[#123F27] cursor-pointer hover:bg-[#EAF3DF]">
                      <Upload className="w-3 h-3" />
                      <span>{uploadingSlot === slot ? 'Uploading...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleUploadPhoto(slot, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {photo.url && (
                    <img
                      src={resolveMediaUrl(photo.url)}
                      alt={`Sample ${slot}`}
                      className="w-full h-24 object-cover rounded-xl bg-white"
                    />
                  )}
                  <input
                    type="text"
                    placeholder="Caption"
                    value={photo.caption}
                    onChange={(e) => setPhoto((p) => ({ ...p, caption: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15"
                  />
                  <input
                    type="text"
                    placeholder="Verification note"
                    value={photo.verification_note}
                    onChange={(e) => setPhoto((p) => ({ ...p, verification_note: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
};
