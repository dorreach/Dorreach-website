export type BlogStatus = 'draft' | 'published';

export const BLOG_CATEGORIES = [
  'Farming',
  'Agricultural Updates',
  'Rice & Grains',
  'Natural Food',
  'Honey & Ghee',
  'Farmer Stories',
  'DorReach Updates',
] as const;

export type BlogCategoryOption = (typeof BLOG_CATEGORIES)[number];

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content_html: string;
  cover_image: string;
  category: string;
  tags: string[];
  author: string;
  author_role: string;
  read_time: string;
  featured: boolean;
  published_at: string | null;
  seo_title: string;
  seo_description: string;
  status: BlogStatus;
  created_at?: string | null;
  updated_at?: string | null;
  created_by?: string | null;
  updated_by?: string | null;
}

export interface BlogPostDetail extends BlogPost {
  related: BlogPost[];
}

export interface BlogCategoryCount {
  category: string;
  count: number;
}

export interface BlogFormPayload {
  title: string;
  slug?: string;
  summary: string;
  content_html: string;
  cover_image: string;
  category: string;
  tags: string[];
  author: string;
  author_role: string;
  read_time: string;
  featured: boolean;
  published_at?: string | null;
  seo_title?: string;
  seo_description?: string;
  status: BlogStatus;
}

export function formatBlogDate(iso: string | null | undefined): string {
  if (!iso) return 'Unscheduled';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}
