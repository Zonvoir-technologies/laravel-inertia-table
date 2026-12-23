import type { APIRoute } from 'astro';
import { api, BlogApiError, configured, postUrl, type Listing, type Post } from '../../lib/blog/api';
import { xml, xmlResponse } from '../../lib/blog/feed';

export const GET: APIRoute = async ({ site, isPrerendered }) => {
  try {
    if (!isPrerendered && !configured()) throw new BlogApiError(503);
    const posts = configured() ? (await api<Listing<Post>>('posts', { per_page: 25 })).data : [];
    const blog = new URL('/blog/', site).href;
    const items = posts.map((post) => {
      const url = xml(new URL(postUrl(post), site).href);
      return `<item><title>${xml(post.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(post.published_at).toUTCString()}</pubDate><description>${xml(post.excerpt)}</description></item>`;
    }).join('');
    return xmlResponse(`<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Zonvoir Table Blog</title><link>${blog}</link><atom:link href="${blog}rss.xml" rel="self" type="application/rss+xml"/><description>Product updates and tutorials from Zonvoir Table.</description>${items}</channel></rss>`, 'application/rss+xml', !isPrerendered);
  } catch (error) {
    if (isPrerendered) throw error;
    return new Response('Blog feed unavailable', { status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' } });
  }
};
