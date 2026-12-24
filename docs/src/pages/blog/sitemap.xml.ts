import type { APIRoute } from 'astro';
import { BlogApiError, catalog, configured, postsForStaticBuild, postUrl, type Post } from '../../lib/blog/api';
import { xml, xmlResponse } from '../../lib/blog/feed';
import { blogSeoConfig } from '../../lib/blog/seo';
import { resolveBlogSeo } from '../../lib/blog/blogSeo';

export const GET: APIRoute = async ({ site, isPrerendered }) => {
  try {
    if (!isPrerendered && !configured()) throw new BlogApiError(503);
    const posts = await (isPrerendered ? postsForStaticBuild() : catalog<Post>('posts'));
    const config = blogSeoConfig(site);
    const urls = new Map<string, string | null>([['/blog/', null]]);
    for (const post of posts) {
      const path = postUrl(post);
      const seo = resolveBlogSeo(post, config);
      if (post.robots_index !== false && seo.canonical === new URL(path, config.site_url).href) {
        urls.set(path, seo.modified ?? seo.published ?? null);
      }
      if (post.category) urls.set(`/blog/category/${post.category.slug}/`, null);
      for (const tag of post.tags) urls.set(`/blog/tag/${tag.slug}/`, null);
    }
    const entries = Array.from(urls, ([path, updated]) =>
      `<url><loc>${xml(new URL(path, config.site_url).href)}</loc>${updated ? `<lastmod>${xml(updated)}</lastmod>` : ''}</url>`,
    );
    return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join('')}</urlset>`, 'application/xml', !isPrerendered);
  } catch (error) {
    if (isPrerendered) throw error;
    return new Response('Blog sitemap unavailable', { status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' } });
  }
};
