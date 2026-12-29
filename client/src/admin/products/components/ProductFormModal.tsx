import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload, ArrowLeft, ArrowRight, Link2, Film } from 'lucide-react';
import type { AdminCategory } from '../../categories/types';
import type {
  AdminProduct,
  AdminProductVariant,
  PackagingType,
  ProductPayload,
  ShippingCategory,
} from '../types';
import type { NutritionRow } from '../../../features/catalog/types';
import { adminProductsApi } from '../api';
import { resolveMediaUrl } from '../../../shared/api/http';
import { slugifyText } from '../../../shared/utils/format';
import { getYouTubeEmbedUrl } from '../../../shared/utils/media';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner, Modal } from '../../../shared/components';
import { useTranslatedList } from '../../../i18n';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  categories: AdminCategory[];
  editingProduct: AdminProduct | null;
}

interface VariantDraft {
  sku: string;
  pack_size: string;
  label: string;
  price: string;
  stock: string;
  active: boolean;
  net_weight_grams: string;
  packaging_weight_grams: string;
  final_packed_weight_grams: string;
  length_cm: string;
  breadth_cm: string;
  height_cm: string;
}

const EMPTY_VARIANT: VariantDraft = {
  sku: '',
  pack_size: '',
  label: '',
  price: '',
  stock: '',
  active: true,
  net_weight_grams: '',
  packaging_weight_grams: '',
  final_packed_weight_grams: '',
  length_cm: '',
  breadth_cm: '',
  height_cm: '',
};

const PACKAGING_TYPE_OPTIONS: { value: PackagingType; label: string }[] = [
  { value: 'GLASS_JAR', label: 'Glass Jar' },
  { value: 'PLASTIC_BOTTLE', label: 'Plastic Bottle' },
  { value: 'POUCH', label: 'Stand-up Pouch' },
  { value: 'TIN', label: 'Metal Tin' },
  { value: 'CORRUGATED_BOX', label: 'Corrugated Box' },
  { value: 'CARTON', label: 'Master Carton' },
  { value: 'OTHER', label: 'Other' },
];

const SHIPPING_CATEGORY_OPTIONS: { value: ShippingCategory; label: string }[] = [
  { value: 'STANDARD', label: 'Standard' },
  { value: 'DRY_GOODS', label: 'Dry Goods' },
  { value: 'LIQUID', label: 'Liquid' },
  { value: 'FRAGILE', label: 'Fragile' },
  { value: 'PERISHABLE', label: 'Perishable' },
  { value: 'BULK', label: 'Bulk' },
];

function numToStr(val?: number | null): string {
  return val !== undefined && val !== null ? String(val) : '';
}

function variantToDraft(v: AdminProductVariant): VariantDraft {
  return {
    sku: v.sku,
    pack_size: v.pack_size,
    label: v.label,
    price: numToStr(v.price),
    stock: numToStr(v.stock),
    active: v.active,
    net_weight_grams: numToStr(v.net_weight_grams),
    packaging_weight_grams: numToStr(v.packaging_weight_grams),
    final_packed_weight_grams: numToStr(v.final_packed_weight_grams),
    length_cm: numToStr(v.length_cm),
    breadth_cm: numToStr(v.breadth_cm),
    height_cm: numToStr(v.height_cm),
  };
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  categories,
  editingProduct,
}) => {
  const tr = useTranslatedList([
    'Edit Product',
    'Add New Product',
    'Configure pack variants, prices, images, videos, and internal stock tracking (hidden from customers).',
    'Cancel',
    'Save Changes',
    'Create Product',
    'Basic Information',
    'Product Name *',
    'Slug',
    'Category *',
    'Badge (optional)',
    'Subtitle',
    'Default Pack Size',
    'Short Description',
    'Full Description',
    'Active',
    'Featured on Homepage',
    'Order:',
    'Product Images (JPEG/PNG/WebP, max 5 MB)',
    'Uploading...',
    'Upload Images',
    'No images uploaded yet.',
    'Product Videos (MP4/WebM/MOV — auto-compressed to ≤ 50 MB, or YouTube URL)',
    'Videos above 50 MB are accepted (up to 500 MB) and automatically compressed to MP4 (≤ 50 MB).',
    'Processing...',
    'Upload Videos',
    'Paste YouTube link or direct video URL (https://...)',
    'Add URL',
    'No videos added yet.',
    'YouTube video',
    'Video',
    'Pack Variants *',
    'Stock is for internal admin tracking only (never shown to customers) and decreases/restores automatically with orders.',
    'Add Variant',
    'Variant',
    'Remove',
    'SKU *',
    'Pack Size *',
    'Display Label *',
    'Price (₹) *',
    'Stock',
    '(Admin tracking only)',
    'Ingredients, Sourcing, Storage & Nutrition (optional)',
    'GST & Shipping Specifications',
    'Used for server-side GST tax invoices and Shiprocket parcel weight/dimensions.',
    'HSN Code',
    'GST Rate (%)',
    'Price includes GST',
    'Weight (grams)',
    'Length (cm)',
    'Breadth (cm)',
    'Height (cm)',
    'Ingredients (one per line)',
    'Highlights (one per line)',
    'Sourcing Details',
    'Processing Info',
    'Storage Instructions',
    'Related Slugs (comma-separated)',
    'Nutrition Rows (per 100g)',
    '+ Add Row',
  ]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [subtitle, setSubtitle] = useState('');
  const [badge, setBadge] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [defaultPackSize, setDefaultPackSize] = useState('');
  const [active, setActive] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [featuredOrder, setFeaturedOrder] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [videos, setVideos] = useState<string[]>([]);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [variants, setVariants] = useState<VariantDraft[]>([{ ...EMPTY_VARIANT }]);
  const [ingredientsText, setIngredientsText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [sourcing, setSourcing] = useState('');
  const [processing, setProcessing] = useState('');
  const [storage, setStorage] = useState('');
  const [nutrition, setNutrition] = useState<NutritionRow[]>([]);
  const [relatedSlugsText, setRelatedSlugsText] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [gstRate, setGstRate] = useState('');
  const [gstInclusive, setGstInclusive] = useState(true);
  const [netWeightGrams, setNetWeightGrams] = useState('');
  const [pkgWeightGrams, setPkgWeightGrams] = useState('');
  const [finalPackedGrams, setFinalPackedGrams] = useState('');
  const [lengthCm, setLengthCm] = useState('');
  const [breadthCm, setBreadthCm] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [packagingType, setPackagingType] = useState<string>('');
  const [shippingCategory, setShippingCategory] = useState<string>('');
  const [fragileOrLiquid, setFragileOrLiquid] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [videoNotice, setVideoNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingProduct) {
      setName(editingProduct.name);
      setSlug(editingProduct.slug);
      setSlugTouched(true);
      setSubtitle(editingProduct.subtitle || '');
      setBadge(editingProduct.badge || '');
      setCategoryId(editingProduct.category_id);
      setShortDesc(editingProduct.short_description);
      setDescription(editingProduct.description);
      setDefaultPackSize(editingProduct.default_pack_size || '');
      setActive(editingProduct.active);
      setFeatured(editingProduct.featured);
      setFeaturedOrder(
        editingProduct.featured_order !== null && editingProduct.featured_order !== undefined
          ? String(editingProduct.featured_order)
          : ''
      );
      setImages([...editingProduct.images]);
      setVideos([...(editingProduct.videos || [])]);
      setVideoUrlInput('');
      setVideoNotice(null);
      setVariants(
        editingProduct.variants.length > 0
          ? editingProduct.variants.map(variantToDraft)
          : [{ ...EMPTY_VARIANT }]
      );
      setIngredientsText(editingProduct.ingredients.join('\n'));
      setHighlightsText(editingProduct.highlights.join('\n'));
      setSourcing(editingProduct.sourcing_details);
      setProcessing(editingProduct.processing_info);
      setStorage(editingProduct.storage_instructions);
      setNutrition(editingProduct.nutrition_per_100g.map((n) => ({ ...n })));
      setRelatedSlugsText(editingProduct.related_slugs.join(', '));
      setHsnCode(editingProduct.hsn_code || '');
      setGstRate(
        editingProduct.gst_rate !== undefined && editingProduct.gst_rate !== null
          ? String(editingProduct.gst_rate)
          : ''
      );
      setGstInclusive(editingProduct.gst_inclusive !== false);
      setNetWeightGrams(numToStr(editingProduct.net_weight_grams));
      setPkgWeightGrams(numToStr(editingProduct.packaging_weight_grams));
      setFinalPackedGrams(
        numToStr(editingProduct.final_packed_weight_grams ?? editingProduct.weight_grams)
      );
      setLengthCm(numToStr(editingProduct.length_cm));
      setBreadthCm(numToStr(editingProduct.breadth_cm));
      setHeightCm(numToStr(editingProduct.height_cm));
      setPackagingType(editingProduct.packaging_type || '');
      setShippingCategory(editingProduct.shipping_category || '');
      setFragileOrLiquid(Boolean(editingProduct.fragile_or_liquid));
    } else {
      setName('');
      setSlug('');
      setSlugTouched(false);
      setSubtitle('');
      setBadge('');
      setCategoryId(categories[0]?.id || '');
      setShortDesc('');
      setDescription('');
      setDefaultPackSize('500 g');
      setActive(true);
      setFeatured(false);
      setFeaturedOrder('');
      setImages([]);
      setVideos([]);
      setVideoUrlInput('');
      setVideoNotice(null);
      setVariants([{ ...EMPTY_VARIANT }]);
      setIngredientsText('');
      setHighlightsText('');
      setSourcing('');
      setProcessing('');
      setStorage('');
      setNutrition([]);
      setRelatedSlugsText('');
      setHsnCode('');
      setGstRate('');
      setGstInclusive(true);
      setNetWeightGrams('');
      setPkgWeightGrams('');
      setFinalPackedGrams('');
      setLengthCm('');
      setBreadthCm('');
      setHeightCm('');
      setPackagingType('');
      setShippingCategory('');
      setFragileOrLiquid(false);
    }
  }, [isOpen, editingProduct, categories]);

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files: File[] = Array.from(fileList);
    setIsUploading(true);
    setError(null);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await adminProductsApi.uploadImage(file);
        uploaded.push(url);
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Image upload failed.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      [copy[idx], copy[next]] = [copy[next], copy[idx]];
      return copy;
    });
  };

  const formatMB = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  const handleUploadVideos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files: File[] = Array.from(fileList);
    const hasLargeFile = files.some((f) => f.size > 50 * 1024 * 1024);
    setIsUploadingVideo(true);
    setError(null);
    setVideoNotice(
      hasLargeFile
        ? 'Uploading & auto-compressing large video(s) to ≤ 50 MB — this may take a moment...'
        : 'Uploading video(s)...'
    );
    try {
      const uploaded: string[] = [];
      const summaries: string[] = [];
      for (const file of files) {
        const res = await adminProductsApi.uploadVideo(file);
        uploaded.push(res.url);
        if (res.compressed) {
          summaries.push(
            `Auto-compressed ${file.name} from ${formatMB(res.original_size_bytes)} to ${formatMB(res.final_size_bytes)}.`
          );
        }
      }
      setVideos((prev) => [...prev, ...uploaded]);
      setVideoNotice(summaries.length > 0 ? summaries.join(' ') : null);
    } catch (err) {
      setVideoNotice(null);
      setError(err instanceof ApiClientError ? err.message : 'Video upload failed.');
    } finally {
      setIsUploadingVideo(false);
      e.target.value = '';
    }
  };

  const handleAddVideoUrl = () => {
    const raw = videoUrlInput.trim();
    if (!raw) return;
    const isValid =
      raw.startsWith('https://') || raw.startsWith('http://') || raw.startsWith('/uploads/');
    if (!isValid) {
      setError('Video URL must start with https://, http://, or /uploads/.');
      return;
    }
    setError(null);
    setVideos((prev) => [...prev, raw]);
    setVideoUrlInput('');
  };

  const moveVideo = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= videos.length) return;
    setVideos((prev) => {
      const copy = [...prev];
      [copy[idx], copy[next]] = [copy[next], copy[idx]];
      return copy;
    });
  };

  const updateVariant = <K extends keyof VariantDraft>(
    idx: number,
    key: K,
    value: VariantDraft[K]
  ) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, [key]: value } : v)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Product name must be at least 2 characters.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }
    if (variants.length === 0) {
      setError('Add at least one pack variant.');
      return;
    }
    for (const v of variants) {
      if (!v.sku.trim() || !v.pack_size.trim() || !v.label.trim()) {
        setError('Every variant needs a SKU, pack size, and display label.');
        return;
      }
      const priceVal = v.price.trim() === '' ? NaN : Number(v.price);
      if (Number.isNaN(priceVal) || priceVal <= 0) {
        setError(`Variant "${v.sku}" must have a valid price greater than 0.`);
        return;
      }
      if (v.stock.trim() !== '' && Number.isNaN(Number(v.stock))) {
        setError(`Variant "${v.sku}" needs a valid stock number.`);
        return;
      }
    }

    const payload: ProductPayload = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      subtitle: subtitle.trim() || null,
      badge: badge.trim() || null,
      category_id: categoryId,
      short_description: shortDesc.trim(),
      description: description.trim(),
      default_pack_size: defaultPackSize.trim() || variants[0].pack_size,
      active,
      featured,
      featured_order: featuredOrder.trim() === '' ? null : Number(featuredOrder),
      images,
      videos,
      gallery_captions: editingProduct?.gallery_captions || [],
      variants: variants.map((v) => ({
        sku: v.sku.trim().toUpperCase(),
        pack_size: v.pack_size.trim(),
        label: v.label.trim(),
        price: Number(v.price),
        mrp: null,
        stock: v.stock.trim() === '' ? 0 : Math.trunc(Number(v.stock)),
        active: v.active,
        net_weight_grams:
          v.net_weight_grams.trim() !== '' ? Math.max(1, Math.trunc(Number(v.net_weight_grams))) : null,
        packaging_weight_grams:
          v.packaging_weight_grams.trim() !== ''
            ? Math.max(0, Math.trunc(Number(v.packaging_weight_grams)))
            : null,
        final_packed_weight_grams:
          v.final_packed_weight_grams.trim() !== ''
            ? Math.max(1, Math.trunc(Number(v.final_packed_weight_grams)))
            : null,
        length_cm: v.length_cm.trim() !== '' ? Math.max(0.5, Number(v.length_cm)) : null,
        breadth_cm: v.breadth_cm.trim() !== '' ? Math.max(0.5, Number(v.breadth_cm)) : null,
        height_cm: v.height_cm.trim() !== '' ? Math.max(0.5, Number(v.height_cm)) : null,
      })),
      ingredients: ingredientsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      highlights: highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      sourcing_details: sourcing.trim(),
      processing_info: processing.trim(),
      storage_instructions: storage.trim(),
      nutrition_per_100g: nutrition.filter((n) => n.nutrient.trim() && n.per_100g.trim()),
      related_slugs: relatedSlugsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ...(hsnCode.trim() ? { hsn_code: hsnCode.trim() } : {}),
      ...(gstRate.trim() !== '' ? { gst_rate: Math.max(0, Math.min(28, Number(gstRate))) } : {}),
      gst_inclusive: gstInclusive,
      net_weight_grams:
        netWeightGrams.trim() !== '' ? Math.max(1, Math.trunc(Number(netWeightGrams))) : null,
      packaging_weight_grams:
        pkgWeightGrams.trim() !== '' ? Math.max(0, Math.trunc(Number(pkgWeightGrams))) : null,
      final_packed_weight_grams:
        finalPackedGrams.trim() !== '' ? Math.max(1, Math.trunc(Number(finalPackedGrams))) : null,
      length_cm: lengthCm.trim() !== '' ? Math.max(0.5, Number(lengthCm)) : null,
      breadth_cm: breadthCm.trim() !== '' ? Math.max(0.5, Number(breadthCm)) : null,
      height_cm: heightCm.trim() !== '' ? Math.max(0.5, Number(heightCm)) : null,
      packaging_type: packagingType ? (packagingType as PackagingType) : null,
      shipping_category: shippingCategory ? (shippingCategory as ShippingCategory) : null,
      fragile_or_liquid: fragileOrLiquid,
    };
    if (
      payload.net_weight_grams !== null &&
      payload.net_weight_grams !== undefined &&
      payload.final_packed_weight_grams !== null &&
      payload.final_packed_weight_grams !== undefined &&
      payload.final_packed_weight_grams < payload.net_weight_grams
    ) {
      setError('Final packed weight cannot be less than net product weight.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      if (editingProduct) {
        await adminProductsApi.update(editingProduct.id, payload);
      } else {
        await adminProductsApi.create(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save product.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingProduct ? `${tr('Edit Product')}: ${editingProduct.name}` : tr('Add New Product')}
      subtitle={tr('Configure pack variants, prices, images, videos, and internal stock tracking (hidden from customers).')}
      maxWidthClass="max-w-4xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            {tr('Cancel')}
          </Button>
          <Button
            size="sm"
            type="submit"
            form="admin-product-form"
            isLoading={isSaving}
            disabled={isUploading || isUploadingVideo}
          >
            {editingProduct ? tr('Save Changes') : tr('Create Product')}
          </Button>
        </>
      }
    >
      <form id="admin-product-form" onSubmit={handleSubmit} className="space-y-6">
        {error && <ErrorBanner message={error} />}

        {/* Core Details */}
        <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
            {tr('Basic Information')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{tr('Product Name *')}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!slugTouched) setSlug(slugifyText(val));
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{tr('Slug')}</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-mono focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{tr('Category *')}</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{tr('Badge (optional)')}</label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="e.g. Bilona Craft"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{tr('Subtitle')}</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Pure & Natural • Unheated Apiary Harvest"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{tr('Default Pack Size')}</label>
              <input
                type="text"
                value={defaultPackSize}
                onChange={(e) => setDefaultPackSize(e.target.value)}
                placeholder="500 g"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#123F27]">{tr('Short Description')}</label>
            <input
              type="text"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#123F27]">{tr('Full Description')}</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1 text-xs font-bold text-[#123F27]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="accent-[#123F27] w-4 h-4"
              />
              <span>{tr('Active')}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#123F27] w-4 h-4"
              />
              <span>{tr('Featured on Homepage')}</span>
            </label>
            {featured && (
              <label className="inline-flex items-center gap-2">
                <span>{tr('Order:')}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={featuredOrder}
                  placeholder="e.g. 1"
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) setFeaturedOrder(e.target.value);
                  }}
                  className="w-20 px-2.5 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
                />
              </label>
            )}
          </div>
        </div>

        {/* Images */}
        <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
              {tr('Product Images (JPEG/PNG/WebP, max 5 MB)')}
            </h3>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold hover:bg-[#123F27] hover:text-white transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? tr('Uploading...') : tr('Upload Images')}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleUploadImages}
                className="hidden"
                disabled={isUploading}
              />
            </label>
          </div>

          {images.length === 0 ? (
            <p className="text-xs text-[#687269]">{tr('No images uploaded yet.')}</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="rounded-xl border border-[#123F27]/12 p-2 bg-[#FAF8EF] space-y-1.5"
                >
                  <img
                    src={resolveMediaUrl(url)}
                    alt={`Product ${idx + 1}`}
                    className="w-full h-24 object-cover rounded-lg bg-white"
                  />
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        className="p-1 rounded bg-white border border-[#123F27]/12 disabled:opacity-40 cursor-pointer"
                        aria-label="Move image left"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        className="p-1 rounded bg-white border border-[#123F27]/12 disabled:opacity-40 cursor-pointer"
                        aria-label="Move image right"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 rounded text-rose-700 hover:bg-rose-50 cursor-pointer"
                      aria-label="Remove image"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Videos */}
        <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                {tr('Product Videos (MP4/WebM/MOV — auto-compressed to ≤ 50 MB, or YouTube URL)')}
              </h3>
              <p className="text-[11px] text-[#687269] mt-0.5">
                {tr('Videos above 50 MB are accepted (up to 500 MB) and automatically compressed to MP4 (≤ 50 MB).')}
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold hover:bg-[#123F27] hover:text-white transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploadingVideo ? tr('Processing...') : tr('Upload Videos')}</span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                multiple
                onChange={handleUploadVideos}
                className="hidden"
                disabled={isUploadingVideo}
              />
            </label>
          </div>

          {videoNotice && (
            <div className="px-3 py-2 rounded-xl bg-[#EAF3DF] border border-[#4D8B38]/30 text-xs font-medium text-[#123F27]">
              {videoNotice}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Link2 className="w-3.5 h-3.5 text-[#687269] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={videoUrlInput}
                onChange={(e) => setVideoUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddVideoUrl();
                  }
                }}
                placeholder={tr('Paste YouTube link or direct video URL (https://...)')}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={handleAddVideoUrl}
              disabled={!videoUrlInput.trim()}
            >
              {tr('Add URL')}
            </Button>
          </div>

          {videos.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-[#687269] pt-1">
              <Film className="w-3.5 h-3.5" />
              <span>{tr('No videos added yet.')}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {videos.map((url, idx) => {
                const embedUrl = getYouTubeEmbedUrl(url);
                return (
                  <div
                    key={`${url}-${idx}`}
                    className="rounded-xl border border-[#123F27]/12 p-2 bg-[#FAF8EF] space-y-1.5"
                  >
                    {embedUrl ? (
                      <iframe
                        src={embedUrl}
                        title={`Product video ${idx + 1}`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-32 rounded-lg bg-black border-0"
                      />
                    ) : (
                      <video
                        src={resolveMediaUrl(url)}
                        controls
                        preload="metadata"
                        className="w-full h-32 rounded-lg bg-black object-cover"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-[#687269] truncate">
                        {embedUrl ? tr('YouTube video') : url.split('/').pop() || tr('Video')}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveVideo(idx, -1)}
                          className="p-1 rounded bg-white border border-[#123F27]/12 disabled:opacity-40 cursor-pointer"
                          aria-label="Move video left"
                        >
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === videos.length - 1}
                          onClick={() => moveVideo(idx, 1)}
                          className="p-1 rounded bg-white border border-[#123F27]/12 disabled:opacity-40 cursor-pointer"
                          aria-label="Move video right"
                        >
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideos((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 rounded text-rose-700 hover:bg-rose-50 cursor-pointer"
                          aria-label="Remove video"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Variants */}
        <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
                {tr('Pack Variants *')}
              </h3>
              <p className="text-[11px] text-[#687269] mt-0.5">
                {tr('Stock is for internal admin tracking only (never shown to customers) and decreases/restores automatically with orders.')}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setVariants((prev) => [...prev, { ...EMPTY_VARIANT }])}
            >
              {tr('Add Variant')}
            </Button>
          </div>

          <div className="space-y-3">
            {variants.map((v, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-[#FAF8EF] border border-[#123F27]/12 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#123F27]/10">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#123F27]">
                    {tr('Variant')} {idx + 1}
                    {v.sku.trim() ? ` — ${v.sku.trim()}` : ''}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123F27] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={v.active}
                        onChange={(e) => updateVariant(idx, 'active', e.target.checked)}
                        className="accent-[#123F27] w-4 h-4"
                      />
                      <span>{tr('Active')}</span>
                    </label>
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                        aria-label={`Remove variant ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{tr('Remove')}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                      {tr('SKU *')}
                    </label>
                    <input
                      type="text"
                      value={v.sku}
                      onChange={(e) => updateVariant(idx, 'sku', e.target.value.toUpperCase())}
                      placeholder="e.g. DR-HNY-500G"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#123F27]/15 text-sm font-mono focus:border-[#4D8B38] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                      {tr('Pack Size *')}
                    </label>
                    <input
                      type="text"
                      value={v.pack_size}
                      onChange={(e) => updateVariant(idx, 'pack_size', e.target.value)}
                      placeholder="e.g. 500 g"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                      {tr('Display Label *')}
                    </label>
                    <input
                      type="text"
                      value={v.label}
                      onChange={(e) => updateVariant(idx, 'label', e.target.value)}
                      placeholder="e.g. 500 g Glass Jar"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                      {tr('Price (₹) *')}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={v.price}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (/^\d*(\.\d{0,2})?$/.test(val)) updateVariant(idx, 'price', val);
                      }}
                      placeholder="e.g. 430"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#123F27]/15 text-sm font-semibold text-[#123F27] focus:border-[#4D8B38] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                      {tr('Stock')} <span className="font-normal normal-case">{tr('(Admin tracking only)')}</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={v.stock}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (/^-?\d*$/.test(val)) updateVariant(idx, 'stock', val);
                      }}
                      placeholder="e.g. 50"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Optional Per-Variant Shipping Weight & Dimension Override (Admin Only) */}
                <details className="pt-1">
                  <summary className="text-[11px] font-bold text-[#4D8B38] cursor-pointer">
                    Optional Variant Shipping Override (Admin Only)
                  </summary>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={v.net_weight_grams}
                      onChange={(e) => {
                        if (/^\d*$/.test(e.target.value)) updateVariant(idx, 'net_weight_grams', e.target.value);
                      }}
                      placeholder="Net (g)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      value={v.packaging_weight_grams}
                      onChange={(e) => {
                        if (/^\d*$/.test(e.target.value)) updateVariant(idx, 'packaging_weight_grams', e.target.value);
                      }}
                      placeholder="Pkg (g)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      value={v.final_packed_weight_grams}
                      onChange={(e) => {
                        if (/^\d*$/.test(e.target.value)) updateVariant(idx, 'final_packed_weight_grams', e.target.value);
                      }}
                      placeholder="Packed (g)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={v.length_cm}
                      onChange={(e) => {
                        if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) updateVariant(idx, 'length_cm', e.target.value);
                      }}
                      placeholder="L (cm)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={v.breadth_cm}
                      onChange={(e) => {
                        if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) updateVariant(idx, 'breadth_cm', e.target.value);
                      }}
                      placeholder="W (cm)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={v.height_cm}
                      onChange={(e) => {
                        if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) updateVariant(idx, 'height_cm', e.target.value);
                      }}
                      placeholder="H (cm)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#123F27]/15 text-xs"
                    />
                  </div>
                </details>
              </div>
            ))}
          </div>
        </div>

        {/* GST & Internal Shipping Configuration (Admin Only) */}
        <div className="bg-white rounded-2xl p-4 border border-[#123F27]/10 space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
              GST &amp; Internal Shipping Configuration (Admin Only)
            </h3>
            <p className="text-[11px] text-[#687269] mt-0.5">
              Never shown to customers. Separate from the customer-facing pack size label; used strictly on the backend for GST tax invoices and Shiprocket billing weights.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                {tr('HSN Code')}
              </label>
              <input
                type="text"
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value.replace(/[^0-9A-Za-z]/g, '').slice(0, 12))}
                placeholder="e.g. 0409"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-mono focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                {tr('GST Rate (%)')}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={gstRate}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^\d*(\.\d{0,2})?$/.test(val)) setGstRate(val);
                }}
                placeholder="e.g. 5 or 12 (0 for exempt)"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gstInclusive}
                  onChange={(e) => setGstInclusive(e.target.checked)}
                  className="accent-[#123F27] w-4 h-4"
                />
                <span>{tr('Price includes GST')}</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#123F27]/8">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                Net Product Weight (g)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={netWeightGrams}
                onChange={(e) => {
                  if (/^\d*$/.test(e.target.value)) setNetWeightGrams(e.target.value);
                }}
                placeholder="e.g. 500"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                Empty Packaging Weight (g)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={pkgWeightGrams}
                onChange={(e) => {
                  if (/^\d*$/.test(e.target.value)) setPkgWeightGrams(e.target.value);
                }}
                placeholder="e.g. 220 (jar/bottle)"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                Final Packed Weight (g) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={finalPackedGrams}
                onChange={(e) => {
                  if (/^\d*$/.test(e.target.value)) setFinalPackedGrams(e.target.value);
                }}
                placeholder={
                  netWeightGrams && pkgWeightGrams
                    ? `Auto: ${Number(netWeightGrams) + Number(pkgWeightGrams)}`
                    : 'Auto = Net + Pkg'
                }
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-semibold text-[#123F27] focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                Package Length (cm) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={lengthCm}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setLengthCm(e.target.value);
                }}
                placeholder="e.g. 15"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                Package Width (cm) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={breadthCm}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setBreadthCm(e.target.value);
                }}
                placeholder="e.g. 12"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                Package Height (cm) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={heightCm}
                onChange={(e) => {
                  if (/^\d*(\.\d{0,1})?$/.test(e.target.value)) setHeightCm(e.target.value);
                }}
                placeholder="e.g. 10"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                Packaging Type
              </label>
              <select
                value={packagingType}
                onChange={(e) => setPackagingType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              >
                <option value="">Select type...</option>
                {PACKAGING_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#687269] uppercase tracking-wider">
                Shipping Category
              </label>
              <select
                value={shippingCategory}
                onChange={(e) => setShippingCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              >
                <option value="">Select category...</option>
                {SHIPPING_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
                <input
                  type="checkbox"
                  checked={fragileOrLiquid}
                  onChange={(e) => setFragileOrLiquid(e.target.checked)}
                  className="accent-[#123F27] w-4 h-4"
                />
                <span>Fragile / Liquid Handling</span>
              </label>
            </div>
          </div>

          {(() => {
            const effFinalG =
              finalPackedGrams.trim() !== ''
                ? Number(finalPackedGrams)
                : (Number(netWeightGrams) || 0) + (Number(pkgWeightGrams) || 0);
            const actualKg = effFinalG > 0 ? effFinalG / 1000 : 0;
            const l = Number(lengthCm) || 0;
            const b = Number(breadthCm) || 0;
            const h = Number(heightCm) || 0;
            const volKg = l > 0 && b > 0 && h > 0 ? (l * b * h) / 5000 : 0;
            const billableKg = Math.max(actualKg, volKg);
            const basis = volKg > actualKg ? 'VOLUMETRIC' : 'ACTUAL';
            if (actualKg === 0 && volKg === 0) return null;
            return (
              <div className="p-3 rounded-xl bg-[#EAF3DF]/60 border border-[#4D8B38]/25 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#123F27]">
                <div className="flex flex-wrap gap-3">
                  <span>
                    Actual: <strong>{actualKg.toFixed(3)} kg</strong>
                  </span>
                  <span>
                    Volumetric (L×W×H÷5000): <strong>{volKg.toFixed(3)} kg</strong>
                  </span>
                  <span>
                    Billable: <strong>{billableKg.toFixed(3)} kg</strong>
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#123F27] text-white font-bold">
                  {basis}
                </span>
              </div>
            );
          })()}
        </div>

        {/* Rich Details (optional) */}
        <details className="bg-white rounded-2xl p-4 border border-[#123F27]/10">
          <summary className="text-xs font-bold uppercase tracking-wider text-[#4D8B38] cursor-pointer">
            {tr('Ingredients, Sourcing, Storage & Nutrition (optional)')}
          </summary>
          <div className="space-y-4 pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#123F27]">
                  {tr('Ingredients (one per line)')}
                </label>
                <textarea
                  rows={3}
                  value={ingredientsText}
                  onChange={(e) => setIngredientsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#123F27]">
                  {tr('Highlights (one per line)')}
                </label>
                <textarea
                  rows={3}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#123F27]">{tr('Sourcing Details')}</label>
                <textarea
                  rows={2}
                  value={sourcing}
                  onChange={(e) => setSourcing(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#123F27]">{tr('Processing Info')}</label>
                <textarea
                  rows={2}
                  value={processing}
                  onChange={(e) => setProcessing(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#123F27]">{tr('Storage Instructions')}</label>
                <textarea
                  rows={2}
                  value={storage}
                  onChange={(e) => setStorage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#123F27]">
                  {tr('Related Slugs (comma-separated)')}
                </label>
                <input
                  type="text"
                  value={relatedSlugsText}
                  onChange={(e) => setRelatedSlugsText(e.target.value)}
                  placeholder="ghee, turmeric, red-chilli"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#123F27]">{tr('Nutrition Rows (per 100g)')}</label>
                <button
                  type="button"
                  onClick={() =>
                    setNutrition((prev) => [...prev, { nutrient: '', per_100g: '', note: '' }])
                  }
                  className="text-xs font-bold text-[#4D8B38] hover:underline cursor-pointer"
                >
                  {tr('+ Add Row')}
                </button>
              </div>
              {nutrition.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={row.nutrient}
                    onChange={(e) =>
                      setNutrition((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, nutrient: e.target.value } : r))
                      )
                    }
                    placeholder="Energy"
                    className="col-span-6 px-2.5 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                  />
                  <input
                    type="text"
                    value={row.per_100g}
                    onChange={(e) =>
                      setNutrition((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, per_100g: e.target.value } : r))
                      )
                    }
                    placeholder="304 kcal"
                    className="col-span-5 px-2.5 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setNutrition((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 text-rose-700 flex justify-center cursor-pointer"
                    aria-label="Remove nutrition row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </details>
      </form>
    </Modal>
  );
};
