import { siteConfig } from './config';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function generateOrganizationSchema() {
  return {
    '@type': 'Organization',
    '@id': `${siteConfig.siteUrl}/#organization`,
    name: siteConfig.company.name,
    url: siteConfig.company.url,
    logo: siteConfig.company.logo,
    sameAs: [
      siteConfig.company.github,
      siteConfig.company.x,
      siteConfig.company.linkedin,
    ],
  };
}

export function generateSoftwareSourceCodeSchema() {
  return {
    '@type': 'SoftwareSourceCode',
    '@id': `${siteConfig.siteUrl}/#software`,
    name: siteConfig.name,
    programmingLanguage: ['PHP', 'Vue', 'React', 'Svelte', 'TypeScript'],
    codeRepository: siteConfig.repository,
    license: siteConfig.license,
    isAccessibleForFree: true,
    description: siteConfig.defaultDescription,
    keywords: siteConfig.defaultKeywords.join(', '),
    runtimePlatform: 'PHP 8.3+, Laravel 11/12/13, Inertia.js 2.x/3.x, Vue 3.4+, React 18/19, Svelte 5+, Tailwind CSS 3.4+/4.0+',
    author: {
      '@id': `${siteConfig.siteUrl}/#organization`,
    },
  };
}

export function generateWebSiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': `${siteConfig.siteUrl}/#website`,
    url: siteConfig.siteUrl,
    name: `${siteConfig.name} Documentation`,
    description: siteConfig.defaultDescription,
    keywords: siteConfig.defaultKeywords.join(', '),
    inLanguage: siteConfig.defaultLocale,
    publisher: {
      '@id': `${siteConfig.siteUrl}/#organization`,
    },
  };
}

export function generateHomeFaqSchema() {
  return {
    '@type': 'FAQPage',
    '@id': `${siteConfig.siteUrl}/#faq`,
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Is Zonvoir Table really free for commercial projects?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. The core Zonvoir Table package remains free and open-source under the Apache License 2.0. You can use it in commercial SaaS apps, internal dashboards, and client deliverables. Zonvoir Table Pro is a separate, optional package for advanced features.',
        },
      },
      {
        '@type': 'Question',
        name: 'What stack versions does Zonvoir Table support?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Zonvoir Table supports PHP 8.3+, Laravel 11, 12, and 13, Inertia.js 2.x and 3.x, Vue 3.4+, React 18/19, Svelte 5+, and Tailwind CSS 3.4+ or 4.0+. Full TypeScript declarations are packaged with every frontend adapter.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does server-side data fetching work without separate API routes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You define tables using PHP classes, such as UsersTable extending Table. In your Inertia controller, return UsersTable::make(). The table orchestrates the Eloquent query, applies current search, sort, and pagination filters from the request, and passes a normalized payload to your Vue, React, or Svelte page. The adapter updates the page via standard Inertia partial reloads.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I customize the design, colors, and cell components?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Zonvoir Table is styled with Tailwind CSS utility classes and includes built-in dark mode support. You can customize theme colors, apply column-level classes, or use Vue slots, React render props/slots, or Svelte 5 snippets to render custom interactive components, avatars, status badges, and action dropdowns in any cell.',
        },
      },
    ],
  };
}

const sectionLabels: Record<string, string> = {
  'getting-started': 'Getting Started',
  'core-concepts': 'Usage & Core Concepts',
  advanced: 'Advanced Guides',
  api: 'API Reference',
};

const sectionLandingUrls: Record<string, string> = {
  'getting-started': `${siteConfig.siteUrl}/getting-started/introduction/`,
  'core-concepts': `${siteConfig.siteUrl}/core-concepts/basic-usage/`,
  advanced: `${siteConfig.siteUrl}/advanced/slots/`,
  api: `${siteConfig.siteUrl}/api/`,
};

export function generateBreadcrumbSchema(slug: string, title: string) {
  if (!slug || slug === 'index' || slug === '/') {
    return null;
  }

  const parts = slug.split('/').filter(Boolean);
  const items: BreadcrumbItem[] = [
    { name: 'Docs Home', url: `${siteConfig.siteUrl}/` },
  ];

  if (parts.length > 1) {
    const section = parts[0];
    const sectionName = sectionLabels[section] || section;
    const sectionUrl = sectionLandingUrls[section] || `${siteConfig.siteUrl}/${section}/`;
    items.push({ name: sectionName, url: sectionUrl });
  }

  items.push({
    name: title,
    url: `${siteConfig.siteUrl}/${slug}/`,
  });

  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function generateTechArticleSchema(
  slug: string,
  title: string,
  description?: string,
  canonicalUrl?: string
) {
  if (!slug || slug === 'index' || slug === '/') {
    return null;
  }

  const url = canonicalUrl || `${siteConfig.siteUrl}/${slug}/`;
  const parts = slug.split('/').filter(Boolean);
  const section = parts.length > 1 ? parts[0] : 'Documentation';
  const sectionName = sectionLabels[section] || section;

  return {
    '@type': 'TechArticle',
    '@id': `${url}#article`,
    headline: title,
    description: description || siteConfig.defaultDescription,
    keywords: siteConfig.defaultKeywords.join(', '),
    url,
    mainEntityOfPage: url,
    inLanguage: siteConfig.defaultLocale,
    isPartOf: {
      '@id': `${siteConfig.siteUrl}/#website`,
    },
    about: {
      '@id': `${siteConfig.siteUrl}/#software`,
    },
    publisher: {
      '@id': `${siteConfig.siteUrl}/#organization`,
    },
    articleSection: sectionName,
    proficiencyLevel: 'Intermediate',
  };
}
