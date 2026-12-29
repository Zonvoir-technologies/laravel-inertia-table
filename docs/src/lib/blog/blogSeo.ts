export interface BlogSeoConfig {
  site_url: string;
  site_name: string;
  default_social_image?: string | null;
  language?: string | null;
  publisher?: {
    name?: string | null;
    url?: string | null;
    logo?: string | null;
  };
}

export function blogDocumentTitle(title: string, siteName: string, page = 1) {
  return [
    title,
    page > 1 ? `Page ${page}` : '',
    title && !title.includes(siteName) ? siteName : '',
  ]
    .filter(Boolean)
    .join(' | ');
}

export interface BlogSeoArticle {
  slug: string;
  title: string;
  excerpt: string;
  seo_title?: string | null;
  seo_description?: string | null;
  canonical_url?: string | null;
  og_title?: string | null;
  og_description?: string | null;
  og_image?: string | null;
  featured_image?: { url: string; alt?: string | null } | null;
  published_at?: string | null;
  updated_at?: string | null;
  author?: { name: string } | null;
  category?: { name: string } | null;
  tags?: { name: string }[];
}

export function httpUrl(
  value?: string | null,
  base?: string,
): string | undefined {
  if (!value?.trim()) return;
  try {
    const url = new URL(value, base);
    if (
      ['https:', 'http:'].includes(url.protocol) &&
      !url.username &&
      !url.password
    )
      return url.href;
  } catch {
    return;
  }
}

export function isoDate(value?: string | null): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return;
  const date = new Date(value);
  if (Number.isFinite(date.getTime())) return date.toISOString();
}

export function resolveBlogSeo(post: BlogSeoArticle, config: BlogSeoConfig) {
  const title = post.seo_title?.trim() || post.title.trim();
  const description = post.seo_description?.trim() || post.excerpt.trim();
  const canonical =
    httpUrl(post.canonical_url) ??
    (post.slug
      ? httpUrl(
         `/blog/${encodeURIComponent(post.slug)}/`,
         config.site_url,
       )
      : undefined);
  const customImage = httpUrl(post.og_image);
  const featured = httpUrl(post.featured_image?.url);
  const image =
    customImage ??
    featured ??
    httpUrl(config.default_social_image, config.site_url);
  const published = isoDate(post.published_at);
  const updated = isoDate(post.updated_at);

  return {
    title,
    description,
    canonical,
    image,
    published,
    modified:
      updated && (!published || updated >= published)
        ? updated
        : undefined,
    ogTitle: post.og_title?.trim() || title,
    ogDescription: post.og_description?.trim() || description,
    imageSource: customImage ? 'custom' : featured ? 'featured' : 'default',
  } as const;
}

export function blogPosting(post: BlogSeoArticle, config: BlogSeoConfig) {
  const seo = resolveBlogSeo(post, config);
  const publisher = config.publisher;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': seo.canonical
      ? `${seo.canonical.split('#')[0]}#blogposting`
      : undefined,
    headline: seo.title || undefined,
    description: seo.description || undefined,
    image: seo.image,
    url: seo.canonical,
    datePublished: seo.published,
    dateModified: seo.modified,
    author: post.author?.name
      ? { '@type': 'Person', name: post.author.name }
      : undefined,
    publisher: publisher?.name
      ? {
         '@type': 'Organization',
         name: publisher.name,
         url: httpUrl(publisher.url),
         logo: httpUrl(publisher.logo, config.site_url),
       }
      : undefined,
    mainEntityOfPage: seo.canonical
      ? { '@type': 'WebPage', '@id': seo.canonical }
      : undefined,
    articleSection: post.category?.name || undefined,
    keywords: post.tags?.length
      ? post.tags.map(({ name }) => name)
      : undefined,
    inLanguage: config.language || undefined,
  };
}
