import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, FolderTree } from 'lucide-react';
import { adminCategoriesApi } from '../api';
import type { AdminCategory, CategoryFormPayload } from '../types';
import { resolveMediaUrl } from '../../../shared/api/http';
import { slugifyText } from '../../../shared/utils/format';
import { ApiClientError } from '../../../shared/types/api';
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Loader,
  Modal,
  Table,
} from '../../../shared/components';
import { useTranslatedList, useTranslation } from '../../../i18n';

const EMPTY_FORM: CategoryFormPayload = {
  name: '',
  slug: '',
  description: '',
  image: '',
  sort_order: 0,
  active: true,
};

export const AdminCategoriesPage: React.FC = () => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Add New Category',
    'Edit Category',
    'Cancel',
    'Save Changes',
    'Create Category',
    'Category Name *',
    'e.g. Natural Oils',
    'Slug',
    'Sort Order',
    'e.g. 1',
    'Description',
    'Short summary for this category',
    'Category Image (optional)',
    'Uploading...',
    'Upload Image',
    'Remove',
    'Active (visible on storefront)',
    'Category name must be at least 2 characters.',
    'Image upload failed.',
    'Could not save category.',
    'Failed to delete category.',
    'Failed to load categories.',
  ]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [form, setForm] = useState<CategoryFormPayload>(EMPTY_FORM);
  const [sortOrderInput, setSortOrderInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const loadCategories = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminCategoriesApi.list();
      setCategories(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load categories.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, sort_order: categories.length + 1 });
    setSortOrderInput(String(categories.length + 1));
    setSlugTouched(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      image: cat.image || '',
      sort_order: cat.sort_order,
      active: cat.active,
    });
    setSortOrderInput(String(cat.sort_order));
    setSlugTouched(true);
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setFormError(null);
    try {
      const url = await adminCategoriesApi.uploadImage(file);
      setForm((prev) => ({ ...prev, image: url }));
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Image upload failed.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setFormError('Category name must be at least 2 characters.');
      return;
    }
    setIsSaving(true);
    setFormError(null);
    try {
      const payload: CategoryFormPayload = {
        name: form.name.trim(),
        slug: form.slug?.trim() || undefined,
        description: form.description?.trim() || null,
        image: form.image?.trim() || null,
        sort_order: sortOrderInput.trim() === '' ? 0 : Math.floor(Number(sortOrderInput)),
        active: form.active,
      };
      if (editing) {
        await adminCategoriesApi.update(editing.id, payload);
      } else {
        await adminCategoriesApi.create(payload);
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not save category.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (cat: AdminCategory) => {
    if (!window.confirm(`Delete category "${cat.name}"? Categories linked to products cannot be deleted.`)) {
      return;
    }
    setError(null);
    try {
      await adminCategoriesApi.remove(cat.id);
      await loadCategories();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete category.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
            {t('admin.categories.title')}
          </h1>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openCreate}>
          {t('admin.categories.addCategory')}
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={t('common.loading')} />
      ) : categories.length === 0 ? (
        <EmptyState
          title={t('common.noResults')}
          icon={<FolderTree className="w-6 h-6" />}
          action={<Button size="sm" onClick={openCreate}>{t('admin.categories.addCategory')}</Button>}
        />
      ) : (
        <Table headers={[t('admin.products.category'), 'Slug', t('common.actions'), t('admin.nav.products'), t('common.status'), t('common.actions')]}>
          {categories.map((cat) => (
            <tr key={cat.id} className="hover:bg-[#FAF8EF]/60">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  {cat.image ? (
                    <img
                      src={resolveMediaUrl(cat.image)}
                      alt={cat.name}
                      className="w-10 h-10 rounded-xl object-cover bg-[#FAF8EF] shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0">
                      <FolderTree className="w-4 h-4" />
                    </div>
                  )}
                  <div>
                    <div className="font-bold text-[#123F27]">{cat.name}</div>
                    {cat.description && (
                      <div className="text-[11px] text-[#687269] line-clamp-1 max-w-xs">
                        {cat.description}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 font-mono text-xs text-[#687269]">{cat.slug}</td>
              <td className="px-4 py-3 font-semibold">{cat.sort_order}</td>
              <td className="px-4 py-3">
                <Badge tone="neutral">{cat.product_count ?? 0}</Badge>
              </td>
              <td className="px-4 py-3">
                <Badge tone={cat.active ? 'green' : 'rose'}>
                  {cat.active ? t('common.active') : t('common.inactive')}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    aria-label={`Edit ${cat.name}`}
                    className="p-2 rounded-lg text-[#123F27] hover:bg-[#EAF3DF] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="p-2 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `${tr('Edit Category')}: ${editing.name}` : tr('Add New Category')}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              {tr('Cancel')}
            </Button>
            <Button
              size="sm"
              type="submit"
              form="admin-category-form"
              isLoading={isSaving}
            >
              {editing ? tr('Save Changes') : tr('Create Category')}
            </Button>
          </>
        }
      >
        <form id="admin-category-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && <ErrorBanner message={tr(formError)} />}

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#123F27]">{tr('Category Name *')}</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name,
                  slug: slugTouched ? prev.slug : slugifyText(name),
                }));
              }}
              placeholder={tr('e.g. Natural Oils')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{tr('Slug')}</label>
              <input
                type="text"
                value={form.slug || ''}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((prev) => ({ ...prev, slug: e.target.value }));
                }}
                placeholder="natural-oils"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#123F27]/15 text-sm font-mono focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#123F27]">{tr('Sort Order')}</label>
              <input
                type="text"
                inputMode="numeric"
                value={sortOrderInput}
                placeholder={tr('e.g. 1')}
                onChange={(e) => {
                  if (/^\d*$/.test(e.target.value)) setSortOrderInput(e.target.value);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#123F27]">{tr('Description')}</label>
            <textarea
              rows={2}
              value={form.description || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder={tr('Short summary for this category')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#123F27]">{tr('Category Image (optional)')}</label>
            <div className="flex items-center gap-3">
              {form.image && (
                <img
                  src={resolveMediaUrl(form.image)}
                  alt="Preview"
                  className="w-14 h-14 rounded-xl object-cover border border-[#123F27]/15 bg-white shrink-0"
                />
              )}
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#123F27]/20 text-xs font-bold text-[#123F27] hover:bg-[#EAF3DF] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? tr('Uploading...') : tr('Upload Image')}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={isUploading}
                />
              </label>
              {form.image && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, image: '' }))}
                  className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                >
                  {tr('Remove')}
                </button>
              )}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#123F27] cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
              className="accent-[#123F27] w-4 h-4"
            />
            <span>{tr('Active (visible on storefront)')}</span>
          </label>
        </form>
      </Modal>
    </div>
  );
};
