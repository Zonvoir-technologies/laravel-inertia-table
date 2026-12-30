import fs from 'node:fs';
import path from 'node:path';

const serverBuild = fs.existsSync(path.resolve('dist/server/entry.mjs'));
const distDir = path.resolve('dist', serverBuild ? 'client' : '');

if (!fs.existsSync(distDir)) {
  console.error('Error: dist directory does not exist. Run "astro build" first.');
  process.exit(1);
}

console.log('🔍 Starting production SEO verification...');

let errors = [];
let warnings = [];

// 1. Verify robots.txt
const robotsPath = path.join(distDir, 'robots.txt');
if (!fs.existsSync(robotsPath)) {
  errors.push('Missing robots.txt in build output.');
} else {
  const robotsContent = fs.readFileSync(robotsPath, 'utf8');
  if (!robotsContent.includes('Sitemap: https://zonvoir-table.com/sitemap-index.xml')) {
    errors.push('robots.txt does not reference https://zonvoir-table.com/sitemap-index.xml');
  }
}

// 2. Verify sitemap
const sitemapIndexPath = path.join(distDir, 'sitemap-index.xml');
if (!fs.existsSync(sitemapIndexPath)) {
  errors.push('Missing sitemap-index.xml in build output.');
} else if ((fs.readFileSync(sitemapIndexPath, 'utf8').match(/\/blog\/sitemap\.xml<\/loc>/g) ?? []).length !== 1) {
  errors.push('Expected one blog sitemap entry in sitemap-index.xml.');
}

const sitemapPath = path.join(distDir, 'sitemap-0.xml');
if (!fs.existsSync(sitemapPath)) {
  errors.push('Missing sitemap-0.xml in build output.');
}

// Helper to crawl all HTML files
function walk(dir) {
  let results = [];
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, item.name);
    if (item.isDirectory()) {
      results.push(...walk(p));
    } else if (p.endsWith('.html')) {
      results.push(p);
    }
  }
  return results;
}

const htmlFiles = walk(distDir);
console.log(`Found ${htmlFiles.length} rendered HTML files in dist/`);

const pageIds = new Map();
const routes = new Set();

// First pass: register routes and IDs
for (const file of htmlFiles) {
  const rel = '/' + path.relative(distDir, file).replace(/\\/g, '/').replace(/index\.html$/, '');
  const route = rel === '//' ? '/' : rel;
  routes.add(route);

  const html = fs.readFileSync(file, 'utf8');
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  pageIds.set(route, ids);
}

// Second pass: audit SEO tags, structured data, and links
for (const file of htmlFiles) {
  const rel = '/' + path.relative(distDir, file).replace(/\\/g, '/').replace(/index\.html$/, '');
  const route = rel === '//' ? '/' : rel;
  const isBlog = route.startsWith('/blog/');
  const is404 = route === '/404.html' || route === '/404/';
  const html = fs.readFileSync(file, 'utf8');

  // Title audit
  const titleMatches = [...html.matchAll(/<title>([^<]*)<\/title>/g)];
  if (titleMatches.length === 0) {
    errors.push(`[${route}] Missing <title> tag.`);
  } else if (titleMatches.length > 1) {
    errors.push(`[${route}] Duplicate <title> tags (${titleMatches.length}).`);
  } else {
    const title = titleMatches[0][1];
    if (!title || title.trim() === '') {
      errors.push(`[${route}] Empty <title> tag.`);
    }
    const brandOccurrences = (title.match(/Zonvoir Table/g) || []).length;
    if (!isBlog && brandOccurrences > 1) {
      errors.push(`[${route}] Duplicate brand in title: "${title}".`);
    }
    if (!is404 && !isBlog) {
      if (title.length < 30) {
        errors.push(`[${route}] Title too short (${title.length} chars, recommended 30-60): "${title}".`);
      } else if (title.length > 60) {
        errors.push(`[${route}] Title too long (${title.length} chars, recommended 30-60): "${title}".`);
      }
    }
  }

  // Meta description audit (excluding 404)
  if (!is404) {
    const descMatches = [...html.matchAll(/<meta\s+name="description"\s+content="([^"]*)"/g)];
    if (descMatches.length === 0) {
      errors.push(`[${route}] Missing <meta name="description"> tag.`);
    } else if (descMatches.length > 1) {
      errors.push(`[${route}] Duplicate <meta name="description"> tags (${descMatches.length}).`);
    } else if (!descMatches[0][1] || descMatches[0][1].trim() === '') {
      errors.push(`[${route}] Empty <meta name="description"> tag.`);
    }

    // Canonical link audit
    const canonicalMatches = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"/g)];
    if (canonicalMatches.length === 0) {
      errors.push(`[${route}] Missing <link rel="canonical"> tag.`);
    } else if (canonicalMatches.length > 1) {
      errors.push(`[${route}] Duplicate <link rel="canonical"> tags (${canonicalMatches.length}).`);
    } else {
      const canonical = canonicalMatches[0][1];
      if (isBlog ? !/^https?:/i.test(canonical) : !canonical.startsWith('https://zonvoir-table.com')) {
        errors.push(`[${route}] Canonical URL does not start with production domain: "${canonical}".`);
      }
      if (!isBlog && !canonical.endsWith('/')) {
        errors.push(`[${route}] Canonical URL does not end with trailing slash: "${canonical}".`);
      }
    }

    // Structured Data (JSON-LD) audit
    const ldJsonMatches = [...html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    let homepageHasFaqPage = false;
    if (ldJsonMatches.length === 0) {
      errors.push(`[${route}] Missing JSON-LD structured data.`);
    } else {
      for (const m of ldJsonMatches) {
        try {
          const parsed = JSON.parse(m[1]);
          const structuredDataItems = Array.isArray(parsed)
            ? parsed
            : Array.isArray(parsed?.['@graph'])
              ? parsed['@graph']
              : [parsed];
          if (
            route === '/' &&
            structuredDataItems.some((item) => {
              const type = item?.['@type'];
              return type === 'FAQPage' || (Array.isArray(type) && type.includes('FAQPage'));
            })
          ) {
            homepageHasFaqPage = true;
          }
          if (!isBlog && (!parsed['@context'] || !parsed['@graph'])) {
            warnings.push(`[${route}] JSON-LD graph does not have standard @graph format.`);
          }
        } catch (e) {
          errors.push(`[${route}] Malformed JSON-LD: ${e.message}`);
        }
      }
    }
    if (route === '/' && !homepageHasFaqPage) {
      errors.push('[/] Homepage JSON-LD is missing FAQPage structured data.');
    }

    // OpenGraph & Twitter audit
    if (!html.includes('property="og:title"')) errors.push(`[${route}] Missing og:title.`);
    if (!html.includes('property="og:description"')) errors.push(`[${route}] Missing og:description.`);
    if (!html.includes('property="og:url"')) errors.push(`[${route}] Missing og:url.`);
    if (!html.includes('property="og:image"')) errors.push(`[${route}] Missing og:image.`);
    if (!html.includes('name="twitter:card"')) errors.push(`[${route}] Missing twitter:card.`);
    if (!html.includes('name="twitter:site"')) errors.push(`[${route}] Missing twitter:site.`);
  }

  if (isBlog) {
    const head = html.split('</head>')[0];
    for (const attribute of ['name="robots"', 'property="og:title"', 'property="og:description"', 'property="og:url"', 'property="og:image"', 'name="twitter:card"']) {
      const count = head.split(attribute).length - 1;
      if (count !== 1) errors.push(`[${route}] Expected one ${attribute} meta tag, found ${count}.`);
    }
  }

  // Broken image source check
  if (html.includes('src="public/')) {
    errors.push(`[${route}] Invalid public/ asset path in rendered HTML.`);
  }

  // Image alt attribute check
  const imgMatches = [...html.matchAll(/<img([^>]*)>/g)];
  for (const m of imgMatches) {
    const attrs = m[1];
    const altMatch = attrs.match(/alt="([^"]*)"/);
    if (!altMatch || (!isBlog && altMatch[1].trim() === '')) {
      errors.push(`[${route}] Image missing or empty alt attribute: <img${attrs}>`);
    }
  }

  // Internal link audit: only evaluate <a href="...">
  const editorialBlock = isBlog ? (html.match(/<!-- blog-editorial-start -->([\s\S]*?)<!-- blog-editorial-end -->/)?.[1] ?? '') : '';
  const linkSource = isBlog ? html.replace(/<!-- blog-editorial-start -->[\s\S]*?<!-- blog-editorial-end -->/g, '') : html;
  const anchorMatches = [
    ...[...linkSource.matchAll(/<a\s+[^>]*href="([^"]+)"/g)].map((m) => ({ href: m[1], editorial: false })),
    ...[...editorialBlock.matchAll(/<a\s+[^>]*href="([^"]+)"/g)].map((m) => ({ href: m[1], editorial: true })),
  ];
  for (const { href, editorial } of anchorMatches) {
    if (
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:') ||
      href.startsWith('javascript:') ||
      href.startsWith('#')
    ) {
      if (!editorial && href.startsWith('#')) {
        const hash = href.slice(1);
        const currentIds = pageIds.get(route);
        if (currentIds && !currentIds.has(hash)) {
          errors.push(`[${route}] Broken self-anchor link to "${href}".`);
        }
      }
      continue;
    }

    const [pathAndQuery, hash] = href.split('#');
    const [pathPart] = pathAndQuery.split('?');
    if (serverBuild && pathPart.startsWith('/blog/')) continue;
    let targetRoute = pathPart ? pathPart : route;
    if (targetRoute.startsWith('./')) targetRoute = targetRoute.slice(1);
    if (!targetRoute.endsWith('/') && !targetRoute.includes('.')) targetRoute += '/';

    // Check if target is a static file in dist/
    const staticFilePath = path.join(distDir, pathPart.startsWith('/') ? pathPart.slice(1) : pathPart);
    const isStaticFile = fs.existsSync(staticFilePath);

    // Check if internal route exists
    if (pathPart && !routes.has(targetRoute) && !routes.has(pathPart) && !isStaticFile) {
      errors.push(`[${route}] Broken internal link to "${href}" (resolved as "${targetRoute}").`);
    }

    // Check anchor validity if target route is an HTML page
    if (!editorial && hash && (routes.has(targetRoute) || routes.has(pathPart))) {
      const targetIds = pageIds.get(targetRoute) || pageIds.get(pathPart);
      if (targetIds && !targetIds.has(hash)) {
        errors.push(`[${route}] Broken anchor link to "${href}" (anchor id "${hash}" not found in ${targetRoute}).`);
      }
    }
  }
}

// The LLM indexes contain each source guide once with examples for all three frameworks.
const sourceGuideRoute = (route) => route.replace(/\/(?:react|vue|svelte)\/$/, '/');

// 3. Verify llms.txt
const llmsPath = path.join(distDir, 'llms.txt');
if (!fs.existsSync(llmsPath)) {
  errors.push('Missing llms.txt in build output.');
} else {
  const llmsContent = fs.readFileSync(llmsPath, 'utf8');
  const llmsUrls = [...llmsContent.matchAll(/https:\/\/zonvoir-table\.com(\/[^\s)#]*)/g)].map((m) =>
    m[1].replace(/[.,;:]+$/, ''),
  );
  const llmsRoutes = new Set();

  for (const rawRoute of llmsUrls) {
    if (!rawRoute || rawRoute === '/') continue;
    const normalizedRoute = rawRoute.endsWith('/') || rawRoute.includes('.') ? rawRoute : `${rawRoute}/`;
    llmsRoutes.add(normalizedRoute);
    const staticFilePath = path.join(distDir, rawRoute.replace(/^\//, ''));
    if (!routes.has(normalizedRoute) && !routes.has(rawRoute) && !fs.existsSync(staticFilePath)) {
      errors.push(`[llms.txt] Broken documentation URL: https://zonvoir-table.com${rawRoute}`);
    }
  }

  for (const route of routes) {
    if (route === '/' || route === '/404.html' || route === '/404/') continue;
    if (!llmsRoutes.has(sourceGuideRoute(route))) {
      errors.push(`[llms.txt] Documentation page is not listed in llms.txt: https://zonvoir-table.com${route}`);
    }
  }

  // Keep hand-written facts in llms.txt in sync with their sources of truth.
  const vuePackagePath = path.resolve(process.cwd(), '../vue/package.json');
  const llmsVersion = llmsContent.match(/\*\*Current repo version\*\*: `([^`]+)`/)?.[1];
  if (!llmsVersion) {
    errors.push('[llms.txt] Could not find the "Current repo version" fact.');
  } else if (fs.existsSync(vuePackagePath)) {
    const packageVersion = JSON.parse(fs.readFileSync(vuePackagePath, 'utf8')).version;
    if (llmsVersion !== packageVersion) {
      errors.push(`[llms.txt] Current repo version is ${llmsVersion}, but vue/package.json is ${packageVersion}.`);
    }
  } else {
    warnings.push('[llms.txt] vue/package.json not found; skipped version check.');
  }

  // Pricing in llms.txt must match the plans shown on the homepage (#pricing section).
  const formatPlans = (plans) =>
    [...plans].map(([name, { price, period }]) => `${name} $${price}/${period}`).join('; ') || 'none';
  const llmsPricingLine = llmsContent.match(/^- \*\*Pricing\*\*:.*$/m)?.[0] ?? '';
  const llmsPlans = new Map(
    [...llmsPricingLine.matchAll(/([A-Z][A-Za-z ]+?):\s*\$(\d+(?:\.\d+)?)\s*\/?\s*(year|month|forever)/g)].map((m) => [
      m[1].trim(),
      { price: m[2], period: m[3] },
    ]),
  );

  const homepagePath = path.join(distDir, 'index.html');
  const homepageHtml = fs.existsSync(homepagePath) ? fs.readFileSync(homepagePath, 'utf8') : '';
  const pricingStart = homepageHtml.search(/<section[^>]*\bid="pricing"/);
  const homepagePlans = new Map();
  if (pricingStart !== -1) {
    const pricingHtml = homepageHtml.slice(pricingStart, homepageHtml.indexOf('</section>', pricingStart));
    const cards = pricingHtml.split(/<h3\b/).slice(1);
    for (const card of cards) {
      const name = card.match(/^[^>]*>([^<]+)<\/h3>/)?.[1].trim();
      const text = card.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
      const price = text.match(/\$\s*(\d+(?:\.\d+)?)\s*\/\s*(year|month|forever)\b/);
      if (name && price) homepagePlans.set(name, { price: price[1], period: price[2] });
    }
  }

  if (llmsPlans.size === 0) {
    errors.push('[llms.txt] Could not parse the "Pricing" fact (expected "Plan Name: $N/year" entries).');
  } else if (homepagePlans.size === 0) {
    errors.push('[llms.txt] Could not find pricing plans in the homepage #pricing section; cannot verify llms.txt pricing.');
  } else {
    const errorCountBefore = errors.length;
    for (const [name, plan] of homepagePlans) {
      const llmsPlan = llmsPlans.get(name);
      if (!llmsPlan) {
        errors.push(`[llms.txt] Pricing is missing the homepage plan "${name}" ($${plan.price}/${plan.period}).`);
      } else if (llmsPlan.price !== plan.price || llmsPlan.period !== plan.period) {
        errors.push(
          `[llms.txt] "${name}" is $${llmsPlan.price}/${llmsPlan.period} in llms.txt but $${plan.price}/${plan.period} on the homepage.`,
        );
      }
    }
    for (const name of llmsPlans.keys()) {
      if (!homepagePlans.has(name)) {
        errors.push(`[llms.txt] Pricing lists "${name}", which is not a plan on the homepage.`);
      }
    }
    if (errors.length > errorCountBefore) {
      errors.push(`[llms.txt] llms.txt pricing: ${formatPlans(llmsPlans)} | Homepage pricing: ${formatPlans(homepagePlans)}`);
    }
  }
}

// 4. Verify llms-full.txt (generated by src/pages/llms-full.txt.ts)
const llmsFullPath = path.join(distDir, 'llms-full.txt');
if (!fs.existsSync(llmsFullPath)) {
  errors.push('Missing llms-full.txt in build output.');
} else {
  const llmsFullContent = fs.readFileSync(llmsFullPath, 'utf8');
  const excludedFromFull = new Set(['/', '/404.html', '/404/', '/privacy-policy/', '/terms-and-conditions/']);

  for (const route of routes) {
    if (excludedFromFull.has(route)) continue;
    if (!llmsFullContent.includes(`Source: https://zonvoir-table.com${sourceGuideRoute(route)}\n`)) {
      errors.push(`[llms-full.txt] Missing documentation page: https://zonvoir-table.com${route}`);
    }
  }

  // Raw HTML from doc pages must be converted to Markdown. Code fences and inline code
  // (e.g. "use `<div>` as the wrapper") legitimately contain tags, so they are skipped.
  const stripInlineCode = (line) => line.replace(/(`+)(?!`)([^\n]*?[^`\n])\1(?!`)/g, '');
  let fence = null;
  llmsFullContent.split('\n').forEach((line, index) => {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence === null && marker) fence = marker;
    else if (fence !== null) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = null;
    } else if (/<\/?(div|span|svg|details|summary|p|ul|li|a|code|pre|strong)\b[^>]*>/i.test(stripInlineCode(line))) {
      errors.push(`[llms-full.txt] Unconverted HTML on line ${index + 1}: ${line.trim().slice(0, 120)}`);
    } else if (/(^|[\s(])``([\s|.,;:)]|$)/.test(line)) {
      // An empty inline code span means the HTML conversion stripped its contents.
      errors.push(`[llms-full.txt] Empty inline code (content lost in conversion) on line ${index + 1}: ${line.trim().slice(0, 120)}`);
    }
  });
}

console.log('--- Verification Summary ---');
if (warnings.length > 0) {
  console.log(`⚠️  ${warnings.length} warning(s):`);
  warnings.forEach((w) => console.log('   ' + w));
}

if (errors.length > 0) {
  console.error(`❌ ${errors.length} SEO error(s) detected:`);
  errors.forEach((e) => console.error('   ' + e));
  process.exit(1);
} else {
  console.log('✅ ALL SEO AUDIT & VALIDATION CHECKS PASSED WITH ZERO ERRORS!');
}
