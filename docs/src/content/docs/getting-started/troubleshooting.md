---
title: Troubleshooting & Bug Reports
description: Diagnose common Zonvoir Table installation, styling, data, and navigation problems, and report reproducible bugs.
---

Start by confirming the installed backend and frontend adapter versions are compatible, then work through the checks below.

## The table has no styling

Ensure Tailwind scans your installed adapter package. For Tailwind CSS 4, add:

<div class="zv-lang-panel" data-zv-lang="vue">

```css
@source "../../node_modules/@zonvoir/inertia-table-vue/**/*.{js,vue}";
```

</div>

<div class="zv-lang-panel" data-zv-lang="react">

```css
@source "../../node_modules/@zonvoir/inertia-table-react/**/*.{js,jsx,ts,tsx}";
```

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

```css
@source "../../node_modules/@zonvoir/inertia-table-svelte";
```

</div>

For Tailwind CSS 3, include the same package path in `content`. Rebuild your frontend assets after changing the scan configuration. See [Installation](/getting-started/installation/#configure-tailwind-css) for complete examples.

## The table does not render

Check all of the following:

- Your adapter package (`@zonvoir/inertia-table-vue`, `@zonvoir/inertia-table-react`, or `@zonvoir/inertia-table-svelte`) is installed and `ZonvoirTable` is imported from it.
- The page receives a table payload and passes it with the `table` prop (`:table="users"` in Vue, `table={users}` in React/Svelte).
- Use `Table::results()` or a `Table` instance that serializes to results when rendering rows; `Table::payload()` is definition-only.
- The table defines a valid Eloquent model or query.

Use your framework devtools or log the page prop to inspect the payload. The [Payload Shape](/api/payload/) reference shows the expected structure.

## Search, sorting, or pagination does not update

Confirm that the column is marked `searchable()` or `sortable()` as appropriate, and that the table has searchable fields configured for search. Ensure the page is rendered through Inertia so navigation can update query-string state.

For multiple tables on one page, give each table a unique name with `named()` or `as()` to prevent query-string collisions. See [Multiple Tables](/core-concepts/multiple-tables/).

## Changes to configuration have no effect

Clear or rebuild Laravel's configuration cache after changing `config/zonvoir-table.php`:

```bash
php artisan config:clear
php artisan config:cache
```

For frontend changes, restart the Vite development server or rebuild production assets.

## Composer cannot download Zonvoir Table Pro

An HTTP `401` or `403` response from `satis.zonvoir-table.com` usually means Composer is missing valid private repository credentials. Confirm that:

- The repository username and license key match the values in the customer portal.
- The license is entitled to the version being requested.
- CI and deployment environments configure their own Composer authentication.
- Composer is not reading stale credentials from a different global or project-level `auth.json`.

Reconfigure authentication using the command in [Install Zonvoir Table Pro](/getting-started/installation/#install-zonvoir-table-pro-paid). Never paste a license key into a public issue.

## Pro features do not appear

Check that `zonvoir/laravel-inertia-table-pro` is installed and that the table uses `HasProFeatures` or the feature-specific trait, such as `HasFilters`, `HasKanban`, or `HasColumnPersistence`. The frontend still uses `@zonvoir/inertia-table-vue`, `@zonvoir/inertia-table-react`, or `@zonvoir/inertia-table-svelte`; there is no separate Pro frontend package.

For persisted column ordering, also run:

```bash
php artisan migrate
```

After installing or updating Pro, clear Laravel's configuration and route caches before testing again.

## Actions or exports fail

Verify that the package routes are available and that the action or export is authorized for the current user. Inspect the Network tab for the request to `/zonvoir-table/actions` or `/zonvoir-table/exports`, then check Laravel logs for the server exception.

## Report a bug

Please open an issue in the [GitHub issue tracker](https://github.com/Zonvoir-technologies/laravel-inertia-table/issues). Include:

- Backend package and frontend adapter versions
- PHP, Laravel, Vue/React/Svelte, Inertia, Node, and Tailwind versions
- A minimal reproduction, including table and column definitions
- Expected behavior, actual behavior, and the complete error message or stack trace
- Screenshots or a small repository when the problem is visual or environment-specific

Remove credentials, tokens, and private customer data before posting.

### Example issue template

You can use the following dummy example as a guide when reporting an issue on GitHub:

````markdown
### Title
[Bug]: Search query resets pagination unexpectedly when filtering users

### Environment & Versions
- **laravel-inertia-table**: `^1.0.0`
- **@zonvoir/inertia-table-vue**: `^1.0.0`
- **PHP**: `8.2.12`
- **Laravel**: `11.0.0`
- **Vue**: `3.4.0`
- **Inertia.js**: `v2.0`
- **Tailwind CSS**: `v4.0`

### Description
When typing in the search input on page 3 of the table, the query resets to page 1 as expected, but the pagination component UI continues to display "Page 3 of 10".

### Steps to Reproduce
1. Navigate to `/users` with 50+ records.
2. Go to page 3 using the pagination button.
3. Type `"john"` in the search bar.
4. Notice the table rows filter, but the pagination indicator is not synced.

### Table Definition
```php
namespace App\Tables;

use App\Models\User;
use Zonvoir\InertiaTable\Columns\TextColumn;
use Zonvoir\InertiaTable\Table;

class UsersTable extends Table
{
    protected ?string $resource = User::class;

    public function columns(): array
    {
        return [
            TextColumn::make('id', 'ID')->sortable(),
            TextColumn::make('name', 'Name')->searchable(),
            TextColumn::make('email', 'Email')->searchable(),
        ];
    }
}
```

### Frontend Component

Paste the component that renders the table, including its imports and props.

### Expected Behavior
The pagination state in the footer should reset and show "Page 1 of 2".

### Actual Behavior
The footer still displays "Page 3 of 10" while the payload only contains 2 records.

### Error Logs / Screenshots
```text
// Paste any console errors, network response errors, or Laravel log traces here
```
````

Select your framework to copy a frontend component for the `Frontend Component` section.

<div class="zv-lang-panel" data-zv-lang="vue">

```vue
<script setup lang="ts">
import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-vue';

defineProps<{
  users: TableResource;
}>();
</script>

<template>
  <ZonvoirTable :table="users" />
</template>
```

</div>

<div class="zv-lang-panel" data-zv-lang="react">

```tsx
import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-react';

export default function UsersIndex({ users }: { users: TableResource }) {
  return <ZonvoirTable table={users} />;
}
```

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

```svelte
<script lang="ts">
  import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();
</script>

<ZonvoirTable table={users} />
```

</div>
