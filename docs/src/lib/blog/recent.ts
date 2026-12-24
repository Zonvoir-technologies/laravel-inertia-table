import { api, configured, formatDate, postUrl, safeHttpUrl, type Listing, type Post } from './api';

export async function recentPosts() {
  if (!configured()) return [];
  const { data } = await api<Listing<Post>>('posts', { per_page: 3 });

  return data.map((post) => {
    const imageUrl = safeHttpUrl(post.featured_image?.thumbnail_url ?? post.featured_image?.url);
    return {
      title: post.title,
      excerpt: post.excerpt,
      href: postUrl(post),
      date: post.published_at,
      dateLabel: formatDate(post.published_at),
      image: post.featured_image && imageUrl ? { ...post.featured_image, url: imageUrl } : null,
    };
  });
}

export type RecentPost = Awaited<ReturnType<typeof recentPosts>>[number];
