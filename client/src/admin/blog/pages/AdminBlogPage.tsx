import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Search,
  Send,
  Archive,
  Star,
  BookOpen,
} from 'lucide-react';
import { blogApi } from '../api';
import {
  BLOG_CATEGORIES,
  formatBlogDate,
  type BlogPost,
  type BlogStatus,
} from '../types';
import { BlogPreviewModal } from '../components/BlogPreviewModal';
import { resolveMediaUrl } from '../../../shared/api/http';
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

export const AdminBlogPage: React.FC = () => {
  const tr = useTranslatedList([
    'Blog Posts',
    'Create, edit, preview, publish, or unpublish journal articles. Drafts are never visible publicly.',
    'New Blog Post',
    'Search title, slug, summary...',
    'All Categories',
    'All Status',
    'Published',
    'Draft',
    'Loading blog posts...',
    'No blog posts found',
    'Featured',
    'Publish',
    'Unpublish',
    'Delete Blog Post?',
    'Cancel',
    'Delete',
  ]);

  const [items, setItems] = useState<BlogPost[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 1,
  });
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<BlogStatus | ''>('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [previewPost, setPreviewPost] = useState<BlogPost | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await blogApi.listAdmin({
        search,
        category: categoryFilter,
        status: statusFilter,
        page,
        limit: 20,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load blog posts.');
    } finally {
      setIsLoading(false);
    }
  }, [search, categoryFilter, statusFilter, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadList();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadList]);

  const handleToggleStatus = async (post: BlogPost) => {
    const nextStatus: BlogStatus = post.status === 'published' ? 'draft' : 'published';
    setTogglingId(post.id);
    setError(null);
    try {
      await blogApi.update(post.id, { status: nextStatus });
      await loadList();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update post status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    try {
      await blogApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadList();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete blog post.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27]">
            {tr('Blog Posts')}
          </h1>
          <p className="text-xs sm:text-sm text-[#687269] mt-0.5">
            {tr('Create, edit, preview, publish, or unpublish journal articles. Drafts are never visible publicly.')}
          </p>
        </div>
        <Link to="/admin/content/blog/new">
          <Button leftIcon={<Plus className="w-4 h-4" />}>{tr('New Blog Post')}</Button>
        </Link>
      </div>

      {/* Filters */}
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
            placeholder={tr('Search title, slug, summary...')}
            className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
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
          {BLOG_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as BlogStatus | '');
            setPage(1);
          }}
          className="px-3 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs font-semibold text-[#123F27]"
        >
          <option value="">{tr('All Status')}</option>
          <option value="published">{tr('Published')}</option>
          <option value="draft">{tr('Draft')}</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <Loader label={tr('Loading blog posts...')} />
      ) : items.length === 0 ? (
        <EmptyState
          title={tr('No blog posts found')}
          description="Try clearing your filters or create your first article."
        />
      ) : (
        <>
          <Table headers={['Article', 'Category', 'Status', 'Publish Date', 'Actions']}>
            {items.map((post) => (
              <tr key={post.id} className="hover:bg-[#FAF8EF]/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3 min-w-[240px]">
                    {post.cover_image ? (
                      <img
                        src={resolveMediaUrl(post.cover_image)}
                        alt={post.title}
                        className="w-14 h-10 rounded-lg object-cover bg-[#FAF8EF] shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-10 rounded-lg bg-[#EAF3DF] text-[#4D8B38] flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-[#123F27] text-xs line-clamp-1">
                          {post.title}
                        </span>
                        {post.featured && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#D9B65D]/25 text-[#123F27] text-[10px] font-bold">
                            <Star className="w-2.5 h-2.5 fill-[#D9B65D] text-[#D9B65D]" />
                            {tr('Featured')}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-[#687269] truncate">
                        /blog/{post.slug}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#202820] whitespace-nowrap">
                  <span className="px-2.5 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] text-[11px] font-semibold">
                    {post.category}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <Badge tone={post.status === 'published' ? 'green' : 'gold'}>
                    {post.status === 'published' ? tr('Published') : tr('Draft')}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-xs text-[#687269] whitespace-nowrap">
                  {formatBlogDate(post.published_at)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewPost(post)}
                      className="p-2 rounded-lg text-[#123F27] hover:bg-[#EAF3DF] cursor-pointer"
                      title="Preview article"
                      aria-label={`Preview ${post.title}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <Link
                      to={`/admin/content/blog/${post.id}/edit`}
                      className="p-2 rounded-lg text-[#123F27] hover:bg-[#EAF3DF]"
                      title="Edit article"
                      aria-label={`Edit ${post.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      disabled={togglingId === post.id}
                      onClick={() => void handleToggleStatus(post)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                        post.status === 'published'
                          ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'bg-[#EAF3DF] text-[#123F27] hover:bg-[#123F27] hover:text-white'
                      }`}
                    >
                      {post.status === 'published' ? (
                        <>
                          <Archive className="w-3 h-3" />
                          <span>{tr('Unpublish')}</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3 h-3" />
                          <span>{tr('Publish')}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(post)}
                      className="p-2 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                      title="Delete article"
                      aria-label={`Delete ${post.title}`}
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

      <BlogPreviewModal
        isOpen={Boolean(previewPost)}
        onClose={() => setPreviewPost(null)}
        post={previewPost}
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={tr('Delete Blog Post?')}
        subtitle={deleteTarget ? deleteTarget.title : ''}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>
              {tr('Cancel')}
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isDeleting}
              onClick={() => void handleDelete()}
            >
              {tr('Delete')}
            </Button>
          </>
        }
      >
        <p className="text-xs text-[#687269]">
          This permanently deletes the article from MongoDB. Visitors will no longer be able to access{' '}
          <span className="font-mono text-[#123F27]">/blog/{deleteTarget?.slug}</span>.
        </p>
      </Modal>
    </div>
  );
};
