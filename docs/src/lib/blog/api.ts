export const blogPageSize = 12;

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
  featured_image: { url: string; thumbnail_url?: string; alt: string } | null;
}

export interface Article extends Post {
  html: string;
  seo_title: string | null;
  seo_description: string | null;
}

export interface Listing<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
  term?: Term;
}

export function configured(): boolean {
  return Boolean(process.env.BLOG_API_URL || import.meta.env.BLOG_API_URL);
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
  const result = [];
  if (path === 'posts') {
    const first = await api<{ data: T[]; meta: { next_cursor?: string | null } }>(path, {
      pagination: 'cursor',
      per_page: 50,
    });
    if ('next_cursor' in first.meta) {
      result.push(...first.data);
      let cursor = first.meta.next_cursor;
      while (cursor) {
        const response = await api<{ data: T[]; meta: { next_cursor: string | null } }>(path, {
          pagination: 'cursor',
          per_page: 50,
          cursor,
        });
        result.push(...response.data);
        cursor = response.meta.next_cursor;
      }
      return result;
    }
  }

  let page = 1;
  let lastPage: number;
  do {
    const batch: Listing<T> = await api(path, { page, per_page: 50 });
    result.push(...batch.data);
    lastPage = batch.meta.last_page;
    page++;
  } while (page <= lastPage);
  return result;
}

let snapshot: Promise<Post[]> | undefined;

export function postsForStaticBuild(): Promise<Post[]> {
  return (snapshot ??= catalog<Post>('posts'));
}

export function postUrl(post: Post): string {
  return `/blog/${post.slug}/`;
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));
}
