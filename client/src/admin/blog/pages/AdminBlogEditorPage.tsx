import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Save,
  Send,
  Archive,
  Trash2,
  Upload,
  X,
  CheckCircle2,
} from 'lucide-react';
import { blogApi } from '../api';
import {
  BLOG_CATEGORIES,
  toDateInputValue,
  type BlogFormPayload,
  type BlogStatus,
} from '../types';
import { RichTextEditor } from '../components/RichTextEditor';
import { BlogPreviewModal } from '../components/BlogPreviewModal';
import { resolveMediaUrl } from '../../../shared/api/http';
import { slugifyText } from '../../../shared/utils/format';
import { ApiClientError } from '../../../shared/types/api';
import { Badge, Button, ErrorBanner, Loader, Modal } from '../../../shared/components';

export const AdminBlogEditorPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(isEditing);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [summary, setSummary] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [category, setCategory] = useState<string>(BLOG_CATEGORIES[0]);
  const [tagsInput, setTagsInput] = useState('');
  const [author, setAuthor] = useState('DorReach Editorial Desk');
  const [authorRole, setAuthorRole] = useState('Quality & Sourcing Team');
  const [readTime, setReadTime] = useState('4 min read');
  const [publishedAt, setPublishedAt] = useState('');
  const [featured, setFeatured] = useState(false);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [status, setStatus] = useState<BlogStatus>('draft');

  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    blogApi
      .getAdminById(id)
      .then((post) => {
        if (!active) return;
        setTitle(post.title);
        setSlug(post.slug);
        setSlugTouched(true);
        setSummary(post.summary);
        setContentHtml(post.content_html);
        setCoverImage(post.cover_image);
        setCategory(post.category);
        setTagsInput((post.tags || []).join(', '));
        setAuthor(post.author);
        setAuthorRole(post.author_role || '');
        setReadTime(post.read_time || '4 min read');
        setPublishedAt(toDateInputValue(post.published_at));
        setFeatured(Boolean(post.featured));
        setSeoTitle(post.seo_title || '');
        setSeoDescription(post.seo_description || '');
        setStatus(post.status);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load blog post.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched && !isEditing) {
      setSlug(slugifyText(val));
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCover(true);
    setError(null);
    try {
      const url = await blogApi.uploadCover(file);
      setCoverImage(url);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Cover image upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const parsedTags = tagsInput
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const buildPayload = (targetStatus: BlogStatus): BlogFormPayload => ({
    title: title.trim(),
    slug: slug.trim() || slugifyText(title),
    summary: summary.trim(),
    content_html: contentHtml,
    cover_image: coverImage.trim(),
    category,
    tags: parsedTags,
    author: author.trim() || 'DorReach Editorial Desk',
    author_role: authorRole.trim(),
    read_time: readTime.trim() || '4 min read',
    featured,
    published_at: publishedAt || null,
    seo_title: seoTitle.trim() || undefined,
    seo_description: seoDescription.trim() || undefined,
    status: targetStatus,
  });

  const handleSave = async (targetStatus: BlogStatus) => {
    setError(null);
    setSavedMessage(null);

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (summary.trim().length < 5) {
      setError('Summary must be at least 5 characters.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = buildPayload(targetStatus);
      if (isEditing && id) {
        const updated = await blogApi.update(id, payload);
        setSlug(updated.slug);
        setContentHtml(updated.content_html);
        setStatus(updated.status);
        setPublishedAt(toDateInputValue(updated.published_at));
        setSeoTitle(updated.seo_title || '');
        setSeoDescription(updated.seo_description || '');
        setSavedMessage(
          updated.status === 'published'
            ? 'Article updated and published.'
            : 'Article saved as draft.'
        );
      } else {
        const created = await blogApi.create(payload);
        navigate(`/admin/content/blog/${created.id}/edit`, { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save blog post.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    setError(null);
    try {
      await blogApi.remove(id);
      navigate('/admin/content/blog', { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete blog post.');
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <Loader label="Loading article editor..." />;
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/admin/content/blog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123F27] hover:text-[#4D8B38]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Blog Posts</span>
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
              {isEditing ? 'Edit Blog Post' : 'Create Blog Post'}
            </h1>
            <Badge tone={status === 'published' ? 'green' : 'gold'}>
              {status === 'published' ? 'Published' : 'Draft'}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Eye className="w-4 h-4" />}
            onClick={() => setPreviewOpen(true)}
          >
            Preview
          </Button>
          {status === 'published' ? (
            <>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Archive className="w-4 h-4" />}
                isLoading={isSaving}
                onClick={() => void handleSave('draft')}
              >
                Unpublish
              </Button>
              <Button
                size="sm"
                leftIcon={<Save className="w-4 h-4" />}
                isLoading={isSaving}
                onClick={() => void handleSave('published')}
              >
                Update Published
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Save className="w-4 h-4" />}
                isLoading={isSaving}
                onClick={() => void handleSave('draft')}
              >
                Save Draft
              </Button>
              <Button
                size="sm"
                leftIcon={<Send className="w-4 h-4" />}
                isLoading={isSaving}
                onClick={() => void handleSave('published')}
              >
                Publish
              </Button>
            </>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {savedMessage && (
        <div className="px-4 py-3 rounded-2xl bg-[#EAF3DF] border border-[#4D8B38]/30 text-[#123F27] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#4D8B38] shrink-0" />
          <span>{savedMessage}</span>
          {status === 'published' && slug && (
            <Link
              to={`/blog/${slug}`}
              target="_blank"
              className="ml-auto underline text-[#123F27] hover:text-[#4D8B38]"
            >
              View Live
            </Link>
          )}
        </div>
      )}

      {/* Editor Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white rounded-2xl p-5 border border-[#123F27]/12 space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#123F27] mb-1">
                Article Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. How to Identify Truly Aged Sona Masoori Rice"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-semibold text-[#123F27] focus:border-[#4D8B38] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#123F27] mb-1">
                URL Slug * (unique)
              </label>
              <div className="flex items-center rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 overflow-hidden">
                <span className="px-3 py-2 text-xs text-[#687269] bg-[#EAF3DF]/50 border-r border-[#123F27]/10 font-mono">
                  /blog/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="how-to-identify-aged-sona-masoori-rice"
                  className="flex-1 px-3 py-2 bg-transparent text-xs font-mono text-[#123F27] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#123F27] mb-1">
                Summary / Excerpt *
              </label>
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={3}
                maxLength={600}
                placeholder="Brief summary shown on blog cards and article header."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs text-[#202820] focus:border-[#4D8B38] focus:outline-none resize-y"
              />
              <div className="text-[11px] text-[#687269] text-right mt-0.5">
                {summary.length}/600
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#123F27]/12 space-y-2.5">
            <label className="block text-xs font-bold text-[#123F27]">
              Article Content
            </label>
            <RichTextEditor value={contentHtml} onChange={setContentHtml} />
          </div>
        </div>

        {/* Settings Sidebar */}
        <div className="lg:col-span-4 space-y-5">
          {/* Cover Image */}
          <div className="bg-white rounded-2xl p-5 border border-[#123F27]/12 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#123F27]">
              Cover Image
            </div>
            {coverImage ? (
              <div className="relative rounded-xl overflow-hidden border border-[#123F27]/12 aspect-[16/10] bg-[#FAF8EF]">
                <img
                  src={resolveMediaUrl(coverImage)}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setCoverImage('')}
                  aria-label="Remove cover image"
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 text-rose-700 flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#123F27]/25 bg-[#FAF8EF] p-6 text-center text-xs text-[#687269]">
                No cover image uploaded yet
              </div>
            )}

            <label className="inline-flex w-full items-center justify-center gap-2 px-4 py-2 rounded-full bg-[#EAF3DF] text-[#123F27] text-xs font-bold hover:bg-[#123F27] hover:text-white transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingCover ? 'Uploading...' : 'Upload Cover Image'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploadingCover}
                onChange={(e) => void handleCoverUpload(e)}
              />
            </label>

            <input
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="/uploads/blog/... or https://..."
              className="w-full px-3 py-1.5 rounded-lg bg-[#FAF8EF] border border-[#123F27]/15 text-[11px] font-mono text-[#202820]"
            />
          </div>

          {/* Publishing Meta */}
          <div className="bg-white rounded-2xl p-5 border border-[#123F27]/12 space-y-3.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#123F27]">
              Publishing & Metadata
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123F27] mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
              >
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123F27] mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Sona Masoori, Rice Quality, Aged Grain"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#123F27] mb-1">
                  Publish Date
                </label>
                <input
                  type="date"
                  value={publishedAt}
                  onChange={(e) => setPublishedAt(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123F27] mb-1">
                  Read Time
                </label>
                <input
                  type="text"
                  value={readTime}
                  onChange={(e) => setReadTime(e.target.value)}
                  placeholder="4 min read"
                  className="w-full px-2.5 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123F27] mb-1">
                Author
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123F27] mb-1">
                Author Role
              </label>
              <input
                type="text"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="Quality & Sourcing Team"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
              />
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#123F27] rounded"
              />
              <span className="text-xs font-semibold text-[#123F27]">
                Feature this article at the top of Blog
              </span>
            </label>
          </div>

          {/* SEO */}
          <div className="bg-white rounded-2xl p-5 border border-[#123F27]/12 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#123F27]">
              SEO Settings
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123F27] mb-1">
                SEO Title
              </label>
              <input
                type="text"
                value={seoTitle}
                maxLength={160}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder={title || 'Defaults to article title'}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123F27] mb-1">
                SEO Description
              </label>
              <textarea
                value={seoDescription}
                maxLength={320}
                rows={3}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder={summary || 'Defaults to article summary'}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-xs resize-y"
              />
              <div className="text-[11px] text-[#687269] text-right mt-0.5">
                {seoDescription.length}/320
              </div>
            </div>
          </div>

          {isEditing && (
            <Button
              variant="danger"
              size="sm"
              className="w-full"
              leftIcon={<Trash2 className="w-4 h-4" />}
              onClick={() => setDeleteModalOpen(true)}
            >
              Delete Article
            </Button>
          )}
        </div>
      </div>

      <BlogPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        post={{
          title,
          summary,
          content_html: contentHtml,
          cover_image: coverImage,
          category,
          tags: parsedTags,
          author,
          author_role: authorRole,
          read_time: readTime,
          published_at: publishedAt || new Date().toISOString(),
          status,
        }}
      />

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Blog Post?"
        subtitle={title}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isDeleting}
              onClick={() => void handleDelete()}
            >
              Delete Permanently
            </Button>
          </>
        }
      >
        <p className="text-xs text-[#687269]">
          This permanently removes the article from MongoDB and the public blog.
        </p>
      </Modal>
    </div>
  );
};
