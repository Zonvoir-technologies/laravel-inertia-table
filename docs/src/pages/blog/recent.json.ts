import type { APIRoute } from 'astro';
import { recentPosts } from '../../lib/blog/recent';

export const GET: APIRoute = async ({ isPrerendered }) => {
  const headers = isPrerendered ? undefined : { 'Cache-Control': 'no-store' };

  try {
    return Response.json(await recentPosts(), { headers });
  } catch {
    return Response.json([], {
      status: 503,
      headers: isPrerendered ? undefined : { 'Cache-Control': 'no-store', 'Retry-After': '60' },
    });
  }
};
