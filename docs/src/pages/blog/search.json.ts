import type { APIRoute } from 'astro';
import { postsForStaticBuild } from '../../lib/blog/api';

export const GET: APIRoute = async ({ isPrerendered }) => isPrerendered ? Response.json(
  (await postsForStaticBuild()).map(({ slug, title, excerpt, category, tags }) => ({
    slug, title, excerpt, category: category?.slug, tags: tags.map((tag) => tag.slug),
  })),
) : new Response(null, { status: 404 });
