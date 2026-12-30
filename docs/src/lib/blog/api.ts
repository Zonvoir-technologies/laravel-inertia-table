export const blogPageSize = 12;
export const blogSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const maxCatalogPages = 500;

export interface Term {
  name: string;
  slug: string;
  description?: string | null;
}

export interface Post {
  slug: string;
  title: string;
  excerpt: string;
  author: { name: string };
  category: Term | null;
  tags: Term[];
  published_at: string;
  updated_at: string | null;
  reading_minutes: number;
  canonical_url: string | null;
  robots_index?: boolean | null;
  robots_follow?: boolean | null;
  featured_image: { url: string; thumbnail_url?: string; alt: string } | null;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface Article extends Post {
  html: string;
  faqs?: FaqItem[] | null;
  seo_title: string | null;
  seo_description: string | null;
  og_title?: string | null;
  og_description?: string | null;
  og_image?: string | null;
  structured_data?: Record<string, unknown> | null;
}

export interface Listing<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
  term?: Term;
}

export function isBlogSsr(): boolean {
  return (process.env.BLOG_SSR ?? import.meta.env.BLOG_SSR) === 'true';
}

export function configured(): boolean {
  return Boolean(process.env.BLOG_API_URL || import.meta.env.BLOG_API_URL);
}

export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

export class BlogApiError extends Error {
  constructor(readonly status: number) {
    super(`Blog API returned ${status}`);
  }
}

export async function api<T>(path: string, params?: Record<string, string | number>): Promise<T> {
  const base = process.env.BLOG_API_URL || import.meta.env.BLOG_API_URL;
  if (!base) throw new BlogApiError(503);

  try {
    const url = new URL(path, base.replace(/\/+$/, '') + '/');
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new BlogApiError(503);
    for (const [key, value] of Object.entries(params ?? {})) url.searchParams.set(key, String(value));
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4500),
      redirect: 'error',
    });
    if (!response.ok) throw new BlogApiError(response.status);
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof BlogApiError) throw error;
    throw new BlogApiError(503);
  }
}

export async function catalog<T>(path: string): Promise<T[]> {
  if (!configured()) return [];
  const result: T[] = [];
  if (path === 'posts') {
    const first = await api<{ data: T[]; meta?: { next_cursor?: string | null } }>(path, {
      pagination: 'cursor',
      per_page: 50,
    });
    if (first.meta && typeof first.meta === 'object' && 'next_cursor' in first.meta) {
      if (!Array.isArray(first.data)) throw new BlogApiError(502);
      result.push(...first.data);
      const seen = new Set<string>();
      let cursor = first.meta.next_cursor;
      let iterations = 1;
      while (cursor) {
        if (seen.has(cursor) || iterations >= maxCatalogPages) throw new BlogApiError(502);
        seen.add(cursor);
        const response = await api<{ data: T[]; meta?: { next_cursor?: string | null } }>(path, {
          pagination: 'cursor',
          per_page: 50,
          cursor,
        });
        if (!Array.isArray(response.data)) throw new BlogApiError(502);
        result.push(...response.data);
        cursor = response.meta?.next_cursor ?? null;
        iterations++;
      }
      return result;
    }
  }

  let page = 1;
  let lastPage = 1;
  do {
    if (page > maxCatalogPages) throw new BlogApiError(502);
    const batch = await api<Listing<T>>(path, { page, per_page: 50 });
    if (!Array.isArray(batch.data)) throw new BlogApiError(502);
    result.push(...batch.data);
    const reportedLast = Number(batch.meta?.last_page ?? 1);
    lastPage = Number.isFinite(reportedLast) && reportedLast >= 1 ? reportedLast : 1;
    page++;
  } while (page <= lastPage);
  return result;
}

let snapshot: Promise<Post[]> | undefined;

export function postsForStaticBuild(): Promise<Post[]> {
  if (import.meta.env.DEV) return catalog<Post>('posts');

  return (snapshot ??= catalog<Post>('posts').catch((error) => {
    snapshot = undefined;
    throw error;
  }));
}

export function postUrl(post: Post): string {
  return `/blog/${encodeURIComponent(post.slug)}/`;
}

export function formatDate(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(parsed);
}
