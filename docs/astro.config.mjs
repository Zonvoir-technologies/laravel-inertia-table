import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import { loadEnv } from 'vite';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';

const site = 'https://zonvoir-table.com';

const blogSsr = (process.env.BLOG_SSR ?? loadEnv('production', process.cwd(), '').BLOG_SSR) === 'true';

export default defineConfig({
  site,
  trailingSlash: 'always',
  ...(blogSsr ? { adapter: node({ mode: 'standalone' }) } : {}),
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    sitemap({
      filter: (url) => !new URL(url).pathname.startsWith('/blog/'),
      customSitemaps: [new URL('/blog/sitemap.xml', site).href],
    }),
    {
      name: 'zonvoir-blog-rendering',
      hooks: {
        'astro:route:setup': ({ route }) => {
          if (blogSsr && route.component.startsWith('src/pages/blog/')) {
            route.prerender = false;
          }
        },
      },
    },
    starlight({
      disable404Route: true,
      title: 'Zonvoir Table',
      logo: {
        src: './src/assets/logo.svg',
        alt: 'Zonvoir Table Logo',
      },
      favicon: '/favicon.ico',
      description: 'Build Laravel Inertia tables for Vue, React, and Svelte with a free open-source core and optional Pro filters, column reordering, Kanban boards, and inline editing.',
      head: [
        {
          tag: 'script',
          content: `
            (() => {
              var feValid = ['vue', 'react', 'svelte'];
              var qFe = new URLSearchParams(window.location.search).get('framework');
              var fe = feValid.indexOf(qFe) !== -1 ? qFe : 'vue';
              try {
                if (feValid.indexOf(qFe) !== -1) {
                  window.localStorage.setItem('zv-docs-frontend', fe);
                } else {
                  var sFe = window.localStorage.getItem('zv-docs-frontend');
                  if (feValid.indexOf(sFe) !== -1) fe = sFe;
                }
              } catch (e) {}
              document.documentElement.dataset.zvFrontend = fe;
            })();
          `,
        },
        {
          tag: 'script',
          attrs: { type: 'module' },
          content: `
            const revealApiSidebar = () => {
              if (!window.location.pathname.startsWith('/api')) return;

              const sidebar = document.getElementById('starlight__sidebar');
              const apiGroup = [...document.querySelectorAll('#starlight__sidebar details')]
                .find((group) => group.querySelector('summary')?.textContent?.trim().includes('API Reference'));

              if (!sidebar || !apiGroup) return;

              apiGroup.open = true;
              requestAnimationFrame(() => {
                sidebar.scrollTo({
                  top: Math.max(0, apiGroup.offsetTop - (sidebar.clientHeight - apiGroup.offsetHeight) / 2),
                  behavior: 'instant',
                });
              });
            };

            document.addEventListener('DOMContentLoaded', revealApiSidebar);
            document.addEventListener('astro:page-load', revealApiSidebar);
          `,
        },
        {
          tag: 'meta',
          attrs: {
            name: 'keywords',
            content:
              'laravel data table, laravel table, laravel table component, laravel data table package, laravel table package, inertia table, inertia.js table, laravel inertia table, laravel inertia table pro, laravel inertia components, vue data table, vue 3 data table, react data table, svelte data table, svelte 5 data table, laravel vue data table, laravel react data table, laravel svelte data table, server side data table, eloquent data table, inertia vue table, inertia react table, inertia svelte table, laravel datatables alternative, vue 3 data table component, laravel eloquent datatable, server side pagination laravel, tailwind data table, laravel dynamic table, inertia data grid, laravel kanban board, inertia kanban board, laravel inertia kanban, laravel kanban package, vue kanban board, react kanban board, svelte kanban board, drag and drop kanban board, laravel inline editing, inertia inline editing, vue inline editing, react inline editing, svelte inline editing, editable data table, laravel editable table, inline editable data table, laravel advanced filters, laravel pdf export, laravel table pdf export',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'robots',
            content: 'index, follow',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'author',
            content: 'Zonvoir Technologies',
          },
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image',
            content: `${site}/zonvoir-table-social-card.png`,
          },
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:alt',
            content: 'Zonvoir Table — Laravel and Inertia tables, made expressive.',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'twitter:image',
            content: `${site}/zonvoir-table-social-card.png`,
          },
        },
      ],
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/Zonvoir-technologies/laravel-inertia-table',
        },
        {
          icon: 'x.com',
          label: 'X',
          href: 'https://x.com/ZonvoirTable',
        },
        {
          icon: 'linkedin',
          label: 'LinkedIn',
          href: 'https://in.linkedin.com/company/zonvoir-table',
        },
      ],
      customCss: ['./src/styles/docs.css'],
      components: {
        Head: './src/components/seo/Head.astro',
        PageTitle: './src/components/PageTitle.astro',
        SiteTitle: './src/components/SiteTitle.astro',
        Sidebar: './src/components/Sidebar.astro',
        Hero: './src/components/HomeHero.astro',
        Footer: './src/components/Footer.astro',
        PageFrame: './src/components/PageFrame.astro',
        SocialIcons: './src/components/HeaderLinks.astro',
      },
      sidebar: [
        {
          label: 'Getting Started',
          items: [
            { label: 'Introduction', slug: 'getting-started/introduction' },
            { label: 'Requirements', slug: 'getting-started/requirements' },
            { label: 'Installation', slug: 'getting-started/installation' },
            { label: 'AI-Assisted Coding', slug: 'getting-started/ai-assisted-coding' },
            { label: 'Troubleshooting', slug: 'getting-started/troubleshooting' },
          ],
        },
        {
          label: 'Usage',
          items: [
            { label: 'Generate Tables', slug: 'core-concepts/generate-tables' },
            { label: 'Basic Usage', slug: 'core-concepts/basic-usage' },
            { label: 'Transform Data', slug: 'core-concepts/transform-data' },
            { label: 'Multiple Tables', slug: 'core-concepts/multiple-tables' },
            { label: 'Columns', slug: 'core-concepts/columns' },
            { label: 'Toggle Columns', slug: 'core-concepts/toggle-columns' },
            { label: 'Sorting', slug: 'core-concepts/sorting' },
            { label: 'Searching', slug: 'core-concepts/searching' },
            {
              label: 'Filters',
              slug: 'core-concepts/filters',
              badge: {
                text: '★ Pro',
                variant: 'tip',
                class: 'zv-pro-badge',
              },
            },
            {
              label: 'Column Reordering',
              slug: 'core-concepts/column-reorder',
              badge: {
                  text: '★ Pro',
                  variant: 'tip',
                  class: 'zv-pro-badge',
              },
            },
            {
              label: 'Inline Editing',
              slug: 'core-concepts/inline-editing',
              badge: {
                  text: '★ Pro',
                  variant: 'tip',
                  class: 'zv-pro-badge',
              },
            },
            {
              label: 'Kanban Board',
              slug: 'core-concepts/kanban',
              badge: {
                text: '★ Pro',
                variant: 'tip',
                class: 'zv-pro-badge',
              },
            },
            { label: 'Pagination', slug: 'core-concepts/pagination' },
            { label: 'Sticky Columns and Header', slug: 'core-concepts/sticky-columns' },
            { label: 'Empty State', slug: 'core-concepts/empty-state' },
            { label: 'Images', slug: 'core-concepts/images' },
            { label: 'Icons', slug: 'core-concepts/icons' },
            { label: 'Row Links', slug: 'core-concepts/row-links' },
            { label: 'Row Actions', slug: 'core-concepts/row-actions' },
            { label: 'Bulk Actions', slug: 'core-concepts/bulk-actions' },
            { label: 'Exports', slug: 'core-concepts/exports' },
          ],
        },
        {
          label: 'Advanced',
          items: [
            { label: 'Slots', slug: 'advanced/slots' },
            { label: 'Styling', slug: 'advanced/styling' },
            { label: 'Theme', slug: 'advanced/theme' },
            { label: 'Variants', slug: 'advanced/variants' },
            { label: 'Colors', slug: 'advanced/colors' },
            { label: 'Dark Mode', slug: 'advanced/dark-mode' },
            { label: 'Custom Table', slug: 'advanced/custom-table' },
            { label: 'Translations', slug: 'advanced/translations' },
            { label: 'Table Icons', slug: 'advanced/table-icons' },
            { label: 'Template Refs', slug: 'advanced/template-refs' },
            { label: 'TypeScript', slug: 'advanced/typescript' },
            { label: 'Configuration', slug: 'advanced/configuration' },
          ],
        },
        {
          label: 'API Reference',
          items: [
            { label: 'Namespaces', slug: 'api' },
            { label: 'Table', slug: 'api/table' },
            { label: 'Column', slug: 'api/column' },
            {
              label: 'Inline Editing',
              slug: 'api/inline-editing',
              badge: {
                text: '★ Pro',
                variant: 'tip',
                class: 'zv-pro-badge',
              },
            },
            {
              label: 'Column Reordering',
              slug: 'api/column-reordering',
              badge: {
                text: '★ Pro',
                variant: 'tip',
                class: 'zv-pro-badge',
              },
            },
            {
              label: 'Filters',
              slug: 'api/filters',
              badge: {
                text: '★ Pro',
                variant: 'tip',
                class: 'zv-pro-badge',
              },
            },
            {
              label: 'Kanban',
              slug: 'api/kanban',
              badge: {
                text: '★ Pro',
                variant: 'tip',
                class: 'zv-pro-badge',
              },
            },
            { label: 'Actions', slug: 'api/actions-reference' },
            { label: 'Exports', slug: 'api/exports' },
            { label: 'Builders', slug: 'api/builders' },
            { label: 'Configuration', slug: 'api/configuration' },
            { label: 'Frontend API', slug: 'api/frontend-api' },
            { label: 'Payload Shape', slug: 'api/payload' },
            { label: 'Enums', slug: 'api/enums' },
          ],
        },
      ],
    }),
  ],
});
