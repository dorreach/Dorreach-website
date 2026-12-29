import React from 'react';
import { Calendar, Clock, User } from 'lucide-react';
import { Modal } from '../../../shared/components';
import { resolveMediaUrl } from '../../../shared/api/http';
import { formatBlogDate, type BlogStatus } from '../types';
import { sanitizeBlogHtml } from './sanitizePreview';

export interface BlogPreviewData {
  title: string;
  summary: string;
  content_html: string;
  cover_image: string;
  category: string;
  tags: string[];
  author: string;
  author_role: string;
  read_time: string;
  published_at: string | null | undefined;
  status: BlogStatus;
}

interface BlogPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  post: BlogPreviewData | null;
}

export const BlogPreviewModal: React.FC<BlogPreviewModalProps> = ({
  isOpen,
  onClose,
  post,
}) => {
  if (!post) return null;

  const safeHtml = sanitizeBlogHtml(post.content_html);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Article Preview"
      subtitle={
        post.status === 'draft'
          ? 'Draft preview — hidden from public visitors until published.'
          : 'Published article preview'
      }
      maxWidthClass="max-w-4xl"
    >
      <article className="space-y-6">
        {post.status === 'draft' && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
            This post is currently a <strong>Draft</strong>. Only admins can see this preview; public requests to its URL return 404.
          </div>
        )}

        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-full bg-[#EAF3DF] text-[#123F27] font-bold">
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1 text-[#687269]">
              <Calendar className="w-3.5 h-3.5 text-[#4D8B38]" />
              {formatBlogDate(post.published_at)}
            </span>
            <span className="inline-flex items-center gap-1 text-[#687269]">
              <Clock className="w-3.5 h-3.5 text-[#4D8B38]" />
              {post.read_time || '4 min read'}
            </span>
          </div>

          <h1 className="font-serif-display text-2xl sm:text-4xl font-bold text-[#123F27] leading-tight">
            {post.title || 'Untitled Article'}
          </h1>

          <div className="flex items-center gap-2.5 text-xs text-[#687269]">
            <span className="w-8 h-8 rounded-full bg-[#123F27] text-white flex items-center justify-center">
              <User className="w-4 h-4" />
            </span>
            <div>
              <div className="font-bold text-[#123F27]">{post.author || 'DorReach Editorial Desk'}</div>
              {post.author_role && <div>{post.author_role}</div>}
            </div>
          </div>
        </header>

        {post.cover_image && (
          <div className="rounded-2xl overflow-hidden border border-[#123F27]/12 aspect-[16/9] bg-white">
            <img
              src={resolveMediaUrl(post.cover_image)}
              alt={post.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="bg-white rounded-2xl p-5 sm:p-8 border border-[#123F27]/12 space-y-5">
          {post.summary && (
            <p className="text-sm sm:text-base font-medium text-[#123F27] leading-relaxed border-l-4 border-[#D9B65D] pl-4">
              {post.summary}
            </p>
          )}
          <div
            className="blog-content"
            dangerouslySetInnerHTML={{ __html: safeHtml || '<p><em>No article content yet.</em></p>' }}
          />
          {post.tags.length > 0 && (
            <div className="pt-4 border-t border-[#123F27]/10 flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full bg-[#FAF8EF] border border-[#123F27]/12 text-[11px] font-medium text-[#123F27]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>
    </Modal>
  );
};
