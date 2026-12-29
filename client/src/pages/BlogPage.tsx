import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Search,
  Calendar,
  Clock,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  User,
} from 'lucide-react';
import { blogApi } from '../admin/blog/api';
import {
  formatBlogDate,
  type BlogCategoryCount,
  type BlogPost,
  type BlogPostDetail,
} from '../admin/blog/types';
import { sanitizeBlogHtml } from '../admin/blog/components/sanitizePreview';
import { resolveMediaUrl } from '../shared/api/http';
import { ApiClientError } from '../shared/types/api';
import { ErrorBanner, Loader } from '../shared/components';
import { useTranslatedList } from '../i18n';

export const BlogPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategoryCount[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoadingList, setIsLoadingList] = useState(!slug);
  const [listError, setListError] = useState<string | null>(null);

  const [activeArticle, setActiveArticle] = useState<BlogPostDetail | null>(null);
  const [isLoadingArticle, setIsLoadingArticle] = useState(Boolean(slug));
  const [articleError, setArticleError] = useState<string | null>(null);
  const [articleNotFound, setArticleNotFound] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Load published categories for listing filter pills
  useEffect(() => {
    if (slug) return;
    let active = true;
    blogApi
      .getCategories()
      .then((rows) => {
        if (active) setCategories(rows);
      })
      .catch(() => {
        // Non-blocking fallback
      });
    return () => {
      active = false;
    };
  }, [slug]);

  // Load published blog posts list
  useEffect(() => {
    if (slug) return;
    let active = true;
    setIsLoadingList(true);
    setListError(null);
    blogApi
      .listPublic({
        category: selectedCategory === 'All' ? undefined : selectedCategory,
        search: debouncedSearch || undefined,
        page: 1,
        limit: 50,
      })
      .then((res) => {
        if (active) setPosts(res.items);
      })
      .catch((err) => {
        if (active) {
          setListError(
            err instanceof ApiClientError
              ? err.message
              : 'Unable to load blog articles right now.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [slug, selectedCategory, debouncedSearch]);

  // Load published article by slug
  useEffect(() => {
    if (!slug) {
      setActiveArticle(null);
      setArticleNotFound(false);
      setArticleError(null);
      return;
    }
    let active = true;
    setIsLoadingArticle(true);
    setArticleNotFound(false);
    setArticleError(null);
    blogApi
      .getPublicBySlug(slug)
      .then((detail) => {
        if (active) setActiveArticle(detail);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 404) {
          setArticleNotFound(true);
        } else {
          setArticleError(
            err instanceof ApiClientError
              ? err.message
              : 'Unable to load this article right now.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingArticle(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  // Apply SEO document title while viewing an article
  useEffect(() => {
    if (!activeArticle) return;
    const prevTitle = document.title;
    document.title = `${activeArticle.seo_title || activeArticle.title} | DorReach`;
    return () => {
      document.title = prevTitle;
    };
  }, [activeArticle]);

  const featuredArticle = useMemo(
    () => posts.find((a) => a.featured) || posts[0] || null,
    [posts]
  );

  const safeArticleHtml = useMemo(
    () => (activeArticle ? sanitizeBlogHtml(activeArticle.content_html) : ''),
    [activeArticle]
  );

  const tr = useTranslatedList([
    'DorReach Journal • Articles',
    'Field Notes & Food Stories',
    'Insights on agricultural supply chains, rice & pulse quality grading, pure natural foods, and community stories.',
    'Featured Article',
    'Read Article',
    'Read More',
    'All Topics',
    'Search articles...',
    'Back to All Blog Articles',
    'Related Articles',
    'No articles found matching your filter.',
    'Reset Blog Filters',
    'Loading articles...',
    'Loading article...',
    'Article Not Found',
    'This article may have been unpublished, removed, or moved to a different link.',
    'Browse Published Articles',
    ...categories.map((c) => c.category),
    ...posts.flatMap((a) => [a.title, a.summary, a.category, a.author_role]),
    ...(activeArticle
      ? [
          activeArticle.title,
          activeArticle.summary,
          activeArticle.category,
          activeArticle.author_role,
          ...activeArticle.tags,
          ...(activeArticle.related || []).flatMap((r) => [r.title, r.category]),
        ]
      : []),
  ]);

  // Article Detail View
  if (slug) {
    if (isLoadingArticle) {
      return (
        <div className="bg-[#FAF8EF] min-h-screen py-20 px-4">
          <Loader label={tr('Loading article...')} />
        </div>
      );
    }

    if (articleNotFound || (!articleError && !activeArticle)) {
      return (
        <div className="bg-[#FAF8EF] min-h-screen py-20 px-4">
          <div className="max-w-xl mx-auto bg-white rounded-3xl p-10 border border-[#123F27]/12 text-center space-y-4">
            <h1 className="font-serif-display text-3xl font-bold text-[#123F27]">
              {tr('Article Not Found')}
            </h1>
            <p className="text-sm text-[#687269]">
              {tr('This article may have been unpublished, removed, or moved to a different link.')}
            </p>
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#123F27] text-white text-xs font-bold hover:bg-[#0B301D]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Browse Published Articles')}</span>
            </Link>
          </div>
        </div>
      );
    }

    if (articleError || !activeArticle) {
      return (
        <div className="bg-[#FAF8EF] min-h-screen py-20 px-4">
          <div className="max-w-xl mx-auto space-y-4">
            <ErrorBanner message={articleError || 'Unable to load article.'} />
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123F27] hover:text-[#4D8B38]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Back to All Blog Articles')}</span>
            </Link>
          </div>
        </div>
      );
    }

    const related = activeArticle.related || [];

    return (
      <div className="bg-[#FAF8EF] min-h-screen pb-20">
        <div className="bg-white border-b border-[#123F27]/10">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123F27] hover:text-[#4D8B38]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Back to All Blog Articles')}</span>
            </Link>
          </div>
        </div>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] font-bold">
                {tr(activeArticle.category)}
              </span>
              <span className="inline-flex items-center gap-1 text-[#687269]">
                <Calendar className="w-3.5 h-3.5 text-[#4D8B38]" />
                {formatBlogDate(activeArticle.published_at)}
              </span>
              <span className="inline-flex items-center gap-1 text-[#687269]">
                <Clock className="w-3.5 h-3.5 text-[#4D8B38]" />
                {activeArticle.read_time}
              </span>
            </div>

            <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#123F27] leading-tight">
              {tr(activeArticle.title)}
            </h1>

            <div className="flex items-center gap-2.5 text-xs text-[#687269] pt-1">
              <span className="w-8 h-8 rounded-full bg-[#123F27] text-white flex items-center justify-center">
                <User className="w-4 h-4" />
              </span>
              <div>
                <div className="font-bold text-[#123F27]">{activeArticle.author}</div>
                {activeArticle.author_role && <div>{tr(activeArticle.author_role)}</div>}
              </div>
            </div>
          </header>

          {activeArticle.cover_image && (
            <div className="rounded-3xl overflow-hidden border border-[#123F27]/12 aspect-[16/9] bg-white shadow-xs">
              <img
                src={resolveMediaUrl(activeArticle.cover_image)}
                alt={activeArticle.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#123F27]/12 space-y-6">
            <p className="text-base sm:text-lg font-medium text-[#123F27] leading-relaxed border-l-4 border-[#D9B65D] pl-4">
              {tr(activeArticle.summary)}
            </p>

            <div
              className="blog-content"
              dangerouslySetInnerHTML={{ __html: safeArticleHtml }}
            />

            {activeArticle.tags && activeArticle.tags.length > 0 && (
              <div className="pt-5 border-t border-[#123F27]/10 flex flex-wrap gap-2">
                {activeArticle.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-[#FAF8EF] border border-[#123F27]/12 text-xs font-medium text-[#123F27]"
                  >
                    #{tr(tag)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Related Articles */}
          {related.length > 0 && (
            <section className="space-y-5 pt-4">
              <h2 className="font-serif-display text-2xl font-bold text-[#123F27]">
                {tr('Related Articles')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {related.map((rel) => (
                  <Link
                    key={rel.id}
                    to={`/blog/${rel.slug}`}
                    className="group bg-white rounded-3xl overflow-hidden border border-[#123F27]/12 hover:shadow-md transition-all flex flex-col"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#FAF8EF]">
                      {rel.cover_image ? (
                        <img
                          src={resolveMediaUrl(rel.cover_image)}
                          alt={rel.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#4D8B38]">
                          <BookOpen className="w-8 h-8" />
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#4D8B38]">
                        {tr(rel.category)}
                      </span>
                      <h3 className="font-serif-display text-base font-bold text-[#123F27] line-clamp-2 group-hover:text-[#4D8B38]">
                        {tr(rel.title)}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>
      </div>
    );
  }

  // Blog Listing View
  return (
    <div className="bg-[#FAF8EF] min-h-screen pb-20">
      {/* Page Hero */}
      <section className="bg-gradient-to-br from-[#EAF3DF] via-[#F4F8EC] to-[#FAF8EF] border-b border-[#123F27]/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#4D8B38]/25 text-[#123F27] text-xs font-bold uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5 text-[#4D8B38]" />
            <span>{tr('DorReach Journal • Articles')}</span>
          </span>
          <h1 className="font-serif-display text-3xl sm:text-5xl font-bold text-[#123F27]">
            {tr('Field Notes & Food Stories')}
          </h1>
          <p className="text-sm sm:text-base text-[#687269] max-w-2xl leading-relaxed">
            {tr('Insights on agricultural supply chains, rice & pulse quality grading, pure natural foods, and community stories.')}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-10">
        {listError && <ErrorBanner message={listError} />}

        {/* Featured Article Banner */}
        {!isLoadingList && featuredArticle && selectedCategory === 'All' && !debouncedSearch && (
          <Link
            to={`/blog/${featuredArticle.slug}`}
            className="group bg-white rounded-3xl overflow-hidden border border-[#123F27]/12 shadow-xs hover:shadow-md transition-all grid grid-cols-1 lg:grid-cols-12"
          >
            <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto overflow-hidden bg-[#EAF3DF]">
              {featuredArticle.cover_image ? (
                <img
                  src={resolveMediaUrl(featuredArticle.cover_image)}
                  alt={featuredArticle.title}
                  className="w-full h-full object-cover object-right group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#4D8B38]">
                  <BookOpen className="w-12 h-12" />
                </div>
              )}
            </div>
            <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-3 py-1 rounded-full bg-[#123F27] text-white font-bold">
                    {tr('Featured Article')}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] font-semibold">
                    {tr(featuredArticle.category)}
                  </span>
                </div>
                <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27] group-hover:text-[#4D8B38] transition-colors">
                  {tr(featuredArticle.title)}
                </h2>
                <p className="text-sm text-[#687269] leading-relaxed">
                  {tr(featuredArticle.summary)}
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-[#123F27]/10 text-xs">
                <span className="text-[#687269]">
                  {formatBlogDate(featuredArticle.published_at)} • {featuredArticle.read_time}
                </span>
                <span className="inline-flex items-center gap-1.5 font-bold text-[#123F27] group-hover:text-[#4D8B38]">
                  <span>{tr('Read Article')}</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          </Link>
        )}

        {/* Category Filters & Search */}
        <div className="bg-white rounded-3xl p-3.5 sm:p-4 border border-[#123F27]/12 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5 sm:pb-0">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#123F27] text-white'
                  : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
              }`}
            >
              {tr('All Topics')}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.category}
                type="button"
                onClick={() => setSelectedCategory(cat.category)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat.category
                    ? 'bg-[#123F27] text-white'
                    : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF3DF]'
                }`}
              >
                {tr(cat.category)}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#687269] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('Search articles...')}
              className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FAF8EF] border border-[#123F27]/15 text-xs focus:border-[#4D8B38] focus:outline-none"
            />
          </div>
        </div>

        {/* Blog Grid */}
        {isLoadingList ? (
          <Loader label={tr('Loading articles...')} />
        ) : posts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-[#123F27]/12 text-center space-y-3">
            <p className="text-sm text-[#202820]">{tr('No articles found matching your filter.')}</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="px-5 py-2 rounded-full bg-[#123F27] text-white text-xs font-bold cursor-pointer"
            >
              {tr('Reset Blog Filters')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((art) => (
              <Link
                key={art.id}
                to={`/blog/${art.slug}`}
                className="group bg-white rounded-3xl overflow-hidden border border-[#123F27]/12 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] bg-[#FAF8EF] overflow-hidden">
                    {art.cover_image ? (
                      <img
                        src={resolveMediaUrl(art.cover_image)}
                        alt={art.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#4D8B38]">
                        <BookOpen className="w-10 h-10" />
                      </div>
                    )}
                  </div>
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3DF] text-[#123F27] font-bold">
                        {tr(art.category)}
                      </span>
                      <span className="text-[#687269]">{art.read_time}</span>
                    </div>
                    <h3 className="font-serif-display text-xl font-bold text-[#123F27] group-hover:text-[#4D8B38] transition-colors leading-snug">
                      {tr(art.title)}
                    </h3>
                    <p className="text-xs text-[#687269] line-clamp-3 leading-relaxed">
                      {tr(art.summary)}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#123F27]/8 flex items-center justify-between text-xs">
                  <span className="text-[#687269]">{formatBlogDate(art.published_at)}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#123F27] group-hover:text-[#4D8B38]">
                    <span>{tr('Read More')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
