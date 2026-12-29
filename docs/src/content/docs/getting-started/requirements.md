---
title: System & Version Requirements
description: Supported PHP, Laravel, Inertia.js, Vue 3, React 18/19, Svelte 5, and Tailwind CSS versions for installing and running Zonvoir Table.
---

Zonvoir Table is built for modern Laravel applications using Inertia.js with first-party **Vue 3**, **React 18/19**, and **Svelte 5** adapters. Before installing, verify that your environment meets the following requirements.

## Backend Requirements

Your Laravel application must meet the following minimum versions:

| Technology | Supported Version | Notes |
| --- | --- | --- |
| **PHP** | 8.3 or newer | Uses modern PHP typing and typed properties |
| **Laravel** | 11.x, 12.x, or 13.x | Fully compatible with modern Illuminate packages |

The Laravel package depends on the following core Illuminate components (installed automatically via Composer):

- `illuminate/database` (Eloquent queries, pagination, relations)
- `illuminate/http` (Request normalization and query string handling)
- `illuminate/support` (Collections and string helpers)

## Frontend Requirements

<div class="zv-lang-panel" data-zv-lang="vue">

The first-party **Vue** adapter (`@zonvoir/inertia-table-vue`) requires:

| Technology | Supported Version | Notes |
| --- | --- | --- |
| **Vue** | 3.4 or newer | Composition API with `<script setup>` |
| **Inertia.js (`@inertiajs/vue3`)** | 2.x or 3.x | Client-side routing, visit helpers, and URL state |
| **Tailwind CSS** | 3.4+ or 4.x | Utility classes and customizable design tokens |

</div>

<div class="zv-lang-panel" data-zv-lang="react">

The first-party **React** adapter (`@zonvoir/inertia-table-react`) requires:

| Technology | Supported Version | Notes |
| --- | --- | --- |
| **React / React DOM** | 18.0+ or 19.0+ | Hooks, forwardRef, and TypeScript types included |
| **Inertia.js (`@inertiajs/react`)** | 2.x or 3.x | Client-side routing, visit helpers, and URL state |
| **Tailwind CSS** | 3.4+ or 4.x | Utility classes and customizable design tokens |

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

The first-party **Svelte** adapter (`@zonvoir/inertia-table-svelte`) requires:

| Technology | Supported Version | Notes |
| --- | --- | --- |
| **Svelte** | 5.0 or newer | Svelte 5 runes (`$state`, `$derived`) and snippets |
| **Inertia.js (`@inertiajs/svelte`)** | 2.x or 3.x | Client-side routing, visit helpers, and URL state |
| **Tailwind CSS** | 3.4+ or 4.x | Utility classes and customizable design tokens |

</div>

First-party adapters are available for **Vue** (`@zonvoir/inertia-table-vue`), **React** (`@zonvoir/inertia-table-react`), and **Svelte** (`@zonvoir/inertia-table-svelte`). Switch the **Frontend Adapter** selector in the sidebar at any time to tailor all documentation examples.

## Package Managers

You will need standard PHP and JavaScript package managers installed:

- **PHP**: Composer 2.x
- **Node.js**: Node 18+ with `npm`, `pnpm`, or `yarn`

## Pro Requirements

The optional paid `zonvoir/laravel-inertia-table-pro` package uses the same PHP, Laravel, Inertia, Tailwind, and frontend adapter versions listed above. Installing it additionally requires:

- A [Zonvoir Table Pro license](https://app.zonvoir-table.com) with access to an entitled release.
- Private Composer repository credentials from the customer portal.
- A database connection and permission to run migrations when using persisted column ordering.

No separate Pro npm package is required. Pro filters, Kanban boards, column persistence, and inline editing are rendered by the same `@zonvoir/inertia-table-vue`, `@zonvoir/inertia-table-react`, and `@zonvoir/inertia-table-svelte` adapters.

## Next Steps

Once your environment meets these requirements:

- Follow the [Installation & Setup](/getting-started/installation/) guide.
- Read [Basic Usage](/core-concepts/basic-usage/) to configure your first table.
