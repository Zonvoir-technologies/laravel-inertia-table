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
  updated_at: '2026-01-03T00:00:00Z', reading_minutes: 2, canonical_url: null,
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
const customSchema = {
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: 'Manual headline </script><script id="injected-json-ld">markup</script>',
};
const third = {
  ...post, slug: 'table-tips', title: 'Table tips', canonical_url: 'not-a-valid-url',
  seo_title: 'Search title <example>', seo_description: 'Search description',
  og_title: 'Social headline', og_description: 'Social summary', og_image: 'https://example.org/social.png',
  robots_follow: false, structured_data: customSchema,
};
const noindex = { ...post, slug: 'table-noindex', title: 'Private indexing preference', robots_index: false };
let published = true;
let available = true;

const api = createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const path = url.pathname.replace('/api/v1/blog/', '');
  const emit = (status, body) => response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  if (!available) return emit(503, {});
  const posts = published ? [post, second, third, noindex] : [second, third, noindex];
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
  emit(200, { data: { seo_title: null, seo_description: null, ...entry,
    html: '<p><a href="#custom-setup">Jump</a> <a href="#user-content-custom-setup">Jump prefixed</a> <a href="#caf%C3%A9">Cafe</a> <a href="#100%">Pct</a></p><h2 id="custom-setup">Setup</h2><h2 id="café">Café</h2><pre><code class="language-typescript">const value = 42;</code></pre><script>unexpectedMarkup()</script>',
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

function assertSeo(html, expected) {
  const head = html.split('</head>')[0];
  assert.equal((head.match(/<title>/g) ?? []).length, 1);
  assert.equal((head.match(/rel="canonical"/g) ?? []).length, 1);
  for (const [attribute, value] of Object.entries(expected)) {
    const matches = [...head.matchAll(new RegExp('<meta (?:name|property)="' + attribute + '" content="([^"]*)"', 'g'))];
    assert.deepEqual(matches.map((match) => match[1]), [value], attribute);
  }
  assert.doesNotMatch(head, /name="keywords"/);
  return [...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]));
}

function assertAutomaticSeo(html) {
  const url = 'https://zonvoir-table.com/blog/table-guide/';
  const schema = assertSeo(html, {
    description: post.excerpt, robots: 'index, follow', 'og:title': post.title,
    'og:description': post.excerpt, 'og:url': url, 'og:image': post.featured_image.url,
    'twitter:card': 'summary_large_image', 'twitter:title': post.title,
    'twitter:description': post.excerpt, 'twitter:image': post.featured_image.url,
  });
  assert.match(html, /rel="canonical" href="https:\/\/zonvoir-table.com\/blog\/table-guide\/"/);
  assert.match(html, /Updated <time datetime="2026-01-03T00:00:00.000Z"/);
  assert.match(html, /Docs team/);
  assert.equal(schema.length, 2);
  const article = schema.find((entry) => entry['@type'] === 'BlogPosting');
  assert.deepEqual(article, {
    '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': url + '#blogposting',
    headline: post.title, description: post.excerpt, image: post.featured_image.url, url,
    datePublished: '2026-01-01T00:00:00.000Z', dateModified: '2026-01-03T00:00:00.000Z',
    author: { '@type': 'Person', name: 'Docs team' },
    publisher: { '@type': 'Organization', name: 'Zonvoir Technologies Pvt Ltd', url: 'https://zonvoir.com/', logo: 'https://zonvoir-table.com/favicon.ico' },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url }, articleSection: 'Guides', keywords: ['Vue'], inLanguage: 'en',
  });
  assert.equal(schema.find((entry) => entry['@type'] === 'BreadcrumbList').itemListElement.at(-1).item, url);
}

function assertCustomSeo(html) {
  const schema = assertSeo(html, {
    description: third.seo_description, robots: 'index, nofollow', 'og:title': third.og_title,
    'og:description': third.og_description, 'og:url': 'https://zonvoir-table.com/blog/table-tips/',
    'og:image': third.og_image, 'twitter:title': third.og_title,
    'twitter:description': third.og_description, 'twitter:image': third.og_image,
  });
  assert.match(html, /<title>Search title &lt;example&gt; \| Zonvoir Table<\/title>/);
  assert.doesNotMatch(html, /<script id="injected-json-ld">/);
  assert.doesNotMatch(html, /property="og:image:alt"/);
  assert.equal(schema.length, 2);
  assert.deepEqual(schema.find((entry) => entry['@type'] === 'BlogPosting'), customSchema);
}

function assertBlogSitemap(xml) {
  assert.match(xml, /<loc>https:\/\/zonvoir-table.com\/blog\/table-guide\/<\/loc><lastmod>2026-01-03T00:00:00.000Z<\/lastmod>/);
  assert.match(xml, /table-tips/);
  assert.doesNotMatch(xml, /table-layout|table-noindex|never-published/);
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
    assertAutomaticSeo(article);
    assertCustomSeo(await readFile('dist/blog/table-tips/index.html', 'utf8'));
    assert.match(await readFile('dist/blog/table-noindex/index.html', 'utf8'), /name="robots" content="noindex, follow"/);
    await assert.rejects(readFile('dist/blog/never-published/index.html', 'utf8'), { code: 'ENOENT' });
    assert.match(article, /https:\/\/example.org\/original.webp/);
    const externalCanonical = await readFile('dist/blog/table-layout/index.html', 'utf8');
    assert.match(externalCanonical, /rel="canonical" href="https:\/\/example.org\/original"/);
    assert.match(externalCanonical, /property="og:image" content="https:\/\/zonvoir-table.com\/zonvoir-table-social-card.png"/);
    assert.doesNotMatch(externalCanonical, /"datePublished":/);
    assert.match(article, /id="article-setup"/);
    assert.match(article, /<a href="#article-setup">Jump<\/a> <a href="#article-setup">Jump prefixed<\/a> <a href="#article-cafe">Cafe<\/a> <a href="#100%">Pct<\/a>/);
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
    assertBlogSitemap(sitemap);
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
    assert.deepEqual((await recent.json()).map((post) => post.href), ['/blog/table-guide/', '/blog/table-layout/', '/blog/table-tips/', '/blog/table-noindex/']);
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
    assertAutomaticSeo(html);
    assertCustomSeo(await (await fetchPage('/blog/table-tips/')).text());
    const noindexPage = await fetchPage('/blog/table-noindex/');
    assert.equal(noindexPage.status, 200);
    assert.match(await noindexPage.text(), /name="robots" content="noindex, follow"/);
    assert.equal((await fetchPage('/blog/never-published/')).status, 404);
    assert.match(html, /hljs-keyword/);
    assert.match(html, /language-typescript/);
    assert.match(html, /id="article-setup"/);
    assert.match(html, /<a href="#article-setup">Jump<\/a> <a href="#article-setup">Jump prefixed<\/a> <a href="#article-cafe">Cafe<\/a> <a href="#100%">Pct<\/a>/);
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
    const outOfRange = await fetchPage('/blog/page/99/');
    assert.equal(outOfRange.status, 404);
    const outOfRangeHtml = await outOfRange.text();
    assert.match(outOfRangeHtml, /This article or page is unavailable\./);
    assert.match(outOfRangeHtml, /href="\/blog\/">Return to the blog/);
    assert.doesNotMatch(outOfRangeHtml, /class="blog-listing"/);
    const sitemap = await (await fetchPage('/blog/sitemap.xml')).text();
    assertBlogSitemap(sitemap);
    const rss = await (await fetchPage('/blog/rss.xml')).text();
    assert.match(rss, /table-guide/);
    assert.doesNotMatch(rss, /Invalid Date/);
    published = false;
    const currentRecent = await (await fetchPage('/blog/recent.json')).json();
    assert.deepEqual(currentRecent.map((post) => post.href), ['/blog/table-layout/', '/blog/table-tips/', '/blog/table-noindex/']);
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
