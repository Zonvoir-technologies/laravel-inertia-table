import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';

const staticBuild = process.argv.includes('--static');
const category = { name: 'Guides', slug: 'guides' };
const tag = { name: 'Vue', slug: 'vue' };
const post = {
  slug: 'table-guide', title: 'A practical table guide', excerpt: 'Published from the Laravel API.',
  author: { name: 'Docs team' }, category, tags: [tag], published_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z', reading_minutes: 2, canonical_url: null,
  featured_image: {
    url: 'https://example.org/original.webp', thumbnail_url: 'https://example.org/thumbnail.webp', alt: 'Table preview',
  },
};
const second = {
  ...post,
  slug: 'table-layout',
  title: 'A guide to table layouts',
  canonical_url: 'https://example.org/original',
  published_at: 'not-a-date',
  featured_image: { url: 'javascript:alert(1)', alt: 'Invalid image' },
};
const third = { ...post, slug: 'table-tips', title: 'Table tips', canonical_url: 'not-a-valid-url' };
let published = true;
let available = true;

const api = createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const path = url.pathname.replace('/api/v1/blog/', '');
  const emit = (status, body) => response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  if (!available) return emit(503, {});
  const posts = published ? [post, second, third] : [second, third];
  if (path === 'posts' || path === 'categories/guides/posts' || path === 'tags/vue/posts') {
    if (path === 'posts' && url.searchParams.get('pagination') === 'cursor') {
      const cursor = url.searchParams.get('cursor');
      const index = cursor ? Number(cursor.replace('page-', '')) : 0;
      const next = posts.length > index + 1 ? `page-${index + 1}` : null;
      return emit(200, { data: posts.slice(index, index + 1), meta: { next_cursor: next } });
    }
    const query = url.searchParams.get('search')?.toLowerCase() ?? '';
    const data = posts.filter((entry) => entry.title.toLowerCase().includes(query));
    return emit(200, { data, meta: { total: data.length, current_page: 1, last_page: 1 },
      term: path.startsWith('categories/') ? category : path.startsWith('tags/') ? tag : undefined });
  }
  if (path === 'categories' || path === 'tags') {
    return emit(200, { data: [path === 'categories' ? category : tag], meta: { last_page: 1 } });
  }
  const entry = posts.find(({ slug }) => path === 'posts/' + slug);
  if (!entry) return emit(404, {});
  emit(200, { data: { ...entry, seo_title: null, seo_description: null,
    html: '<h2>Setup</h2><pre><code class="language-typescript">const value = 42;</code></pre><script>unexpectedMarkup()</script>',
  } });
});

api.listen(0, '127.0.0.1');
await once(api, 'listening');
const env = { ...process.env, BLOG_API_URL: `http://127.0.0.1:${api.address().port}/api/v1/blog`, BLOG_SSR: String(!staticBuild) };

async function runNode(args) {
  const child = spawn(process.execPath, args, { env, stdio: 'inherit' });
  const [code] = await once(child, 'exit');
  assert.equal(code, 0);
}

let server;
try {
  await runNode(['node_modules/astro/bin/astro.mjs', 'build']);
  await runNode(['scripts/seo-validate.mjs']);

  if (staticBuild) {
    const home = await readFile('dist/index.html', 'utf8');
    assert.match(home, /Recent blog posts/);
    assert.match(home, /href="\/blog\/table-guide\/"/);
    assert.match(home, /https:\/\/example.org\/thumbnail.webp/);
    const article = await readFile('dist/blog/table-guide/index.html', 'utf8');
    assert.match(article, /BlogPosting/);
    assert.match(article, /https:\/\/example.org\/original.webp/);
    assert.match(await readFile('dist/blog/table-layout/index.html', 'utf8'), /A guide to table layouts/);
    assert.match(article, /id="article-setup"/);
    assert.doesNotMatch(article, /class="blog-toc"/);
    assert.match(article, /hljs-keyword/);
    assert.match(article, /language-typescript/);
    assert.doesNotMatch(article, /unexpectedMarkup/);
    assert.doesNotMatch(await readFile('dist/blog/table-layout/index.html', 'utf8'), /javascript:alert/);
    assert.match(await readFile('dist/blog/search.json', 'utf8'), /table-guide/);
    const rss = await readFile('dist/blog/rss.xml', 'utf8');
    assert.match(rss, /table-guide/);
    assert.match(rss, /<language>en<\/language>/);
    assert.doesNotMatch(rss, /Invalid Date/);
    const sitemap = await readFile('dist/blog/sitemap.xml', 'utf8');
    assert.match(sitemap, /table-guide/);
    assert.match(sitemap, /table-tips/);
    assert.doesNotMatch(sitemap, /table-layout/);
    assert.match(await readFile('dist/blog/category/guides/index.html', 'utf8'), /A practical table guide/);
    assert.match(await readFile('dist/blog/tag/vue/index.html', 'utf8'), /A practical table guide/);
  } else {
    const listener = createServer().listen(0, '127.0.0.1');
    await once(listener, 'listening');
    const port = listener.address().port;
    await new Promise((resolve) => listener.close(resolve));
    server = spawn(process.execPath, ['dist/server/entry.mjs'], {
      env: { ...env, HOST: '127.0.0.1', PORT: String(port) }, stdio: 'inherit',
    });
    const fetchPage = (path) => fetch(`http://127.0.0.1:${port}${path}`, { signal: AbortSignal.timeout(8000) });

    let ready = false;
    for (let attempt = 0; attempt < 40 && !ready; attempt++) {
      ready = await fetchPage('/').then((res) => res.ok && res.body.cancel().then(() => true)).catch(() => false);
      if (!ready) await delay(200);
    }
    assert.ok(ready, 'Astro server did not start');
    const home = await (await fetchPage('/')).text();
    assert.match(home, /Recent blog posts/);
    assert.match(home, /data-live-recent/);
    const recent = await fetchPage('/blog/recent.json');
    assert.equal(recent.headers.get('cache-control'), 'no-store');
    assert.deepEqual((await recent.json()).map((post) => post.href), ['/blog/table-guide/', '/blog/table-layout/', '/blog/table-tips/']);
    const doc = await fetchPage('/getting-started/introduction/');
    assert.equal(doc.status, 200);
    assert.match(await doc.text(), /href="\/blog\/">Blog/);
    const listing = await fetchPage('/blog/');
    assert.equal(listing.status, 200);
    assert.match(listing.headers.get('cache-control'), /no-store/);
    const listingHtml = await listing.text();
    assert.match(listingHtml, /A practical table guide/);
    assert.doesNotMatch(listingHtml, /role="link" aria-disabled="true"/);
    assert.doesNotMatch(listingHtml, /javascript:alert/);
    const article = await fetchPage('/blog/table-guide/');
    assert.equal(article.status, 200);
    const html = await article.text();
    assert.match(html, /BlogPosting/);
    assert.match(html, /hljs-keyword/);
    assert.match(html, /language-typescript/);
    assert.match(html, /id="article-setup"/);
    assert.doesNotMatch(html, /class="blog-toc"/);
    assert.match(html, /<h1[^>]*>A practical table guide<\/h1>/);
    assert.doesNotMatch(html, /unexpectedMarkup/);
    assert.match(await (await fetchPage('/blog/category/guides/')).text(), /A practical table guide/);
    assert.match(await (await fetchPage('/blog/tag/vue/')).text(), /A practical table guide/);
    const searched = await (await fetchPage('/blog/?q=layouts')).text();
    assert.match(searched, /A guide to table layouts/);
    assert.doesNotMatch(searched, /A practical table guide/);
    const missing = await fetchPage('/blog/unknown/');
    assert.equal(missing.status, 404);
    assert.match(await missing.text(), /<title>Blog page not found \| Zonvoir Table<\/title>/);
    const sitemap = await (await fetchPage('/blog/sitemap.xml')).text();
    assert.match(sitemap, /table-guide/);
    assert.match(sitemap, /table-tips/);
    assert.doesNotMatch(sitemap, /table-layout/);
    const rss = await (await fetchPage('/blog/rss.xml')).text();
    assert.match(rss, /table-guide/);
    assert.doesNotMatch(rss, /Invalid Date/);
    published = false;
    const currentRecent = await (await fetchPage('/blog/recent.json')).json();
    assert.deepEqual(currentRecent.map((post) => post.href), ['/blog/table-layout/', '/blog/table-tips/']);
    assert.equal((await fetchPage('/blog/table-guide/')).status, 404);
    assert.doesNotMatch(await (await fetchPage('/blog/sitemap.xml')).text(), /table-guide/);
    assert.doesNotMatch(await (await fetchPage('/blog/rss.xml')).text(), /table-guide/);
    available = false;
    assert.equal((await fetchPage('/blog/')).status, 503);
    assert.equal((await fetchPage('/blog/recent.json')).headers.get('retry-after'), '60');
    assert.equal((await fetchPage('/blog/rss.xml')).status, 503);
    assert.equal((await fetchPage('/blog/sitemap.xml')).status, 503);
  }
  console.log(`Blog integration passed (${staticBuild ? 'static' : 'Node SSR'}).`);
} finally {
  if (server && server.exitCode === null) server.kill();
  api.close();
}
