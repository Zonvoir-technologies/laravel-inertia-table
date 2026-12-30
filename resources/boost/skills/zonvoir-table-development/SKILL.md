---
name: zonvoir-table-development
description: Build, customize, debug, or test Zonvoir Table data tables in Laravel applications using Inertia with Vue, React, or Svelte. Use for table classes, columns, searching, sorting, pagination, actions, exports, selection, slots, styling, and normalized table payloads.
---

# Zonvoir Table Development

Use the installed package source and the documentation at `https://zonvoir-table.com` as the source of truth. Match examples to the installed version; do not invent fluent methods from other Laravel table packages.

## Architecture

- The Composer package `zonvoir/laravel-inertia-table` owns Eloquent querying, table state, normalized payloads, actions, and exports.
- Use the adapter matching the application's Inertia framework for rendering and interactions.
- Define presentation-independent value mapping in PHP with `mapAs()`. Use Vue slots, React render props, or Svelte snippets for custom markup.
- Treat filters, inline editing, column reordering, and Kanban as Pro features. Use them only when `zonvoir/laravel-inertia-table-pro` is installed or the user explicitly asks to add it.

## Build a Table

Prefer scaffolding when working in a Laravel application:

```bash
php artisan make:zon-table UsersTable --model=User
```

The default location is `app/Tables`. Respect a configured `zonvoir-table.tables_path` or an explicit `--path`.

A basic table class should resemble:

```php
use App\Models\User;
use Zonvoir\InertiaTable\Columns\TextColumn;
use Zonvoir\InertiaTable\Table;

class UsersTable extends Table
{
    protected ?string $resource = User::class;

    public function columns(): array
    {
        return [
            TextColumn::make('name')->sortable()->searchable(),
            TextColumn::make('email')->searchable(),
        ];
    }
}
```

Pass `UsersTable::make()` as the `users` Inertia prop. Install the matching adapter and render the prop with `ZonvoirTable`.

### Vue

```vue
<script setup lang="ts">
import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-vue';

defineProps<{ users: TableResource }>();
</script>

<template>
  <ZonvoirTable :table="users" />
</template>
```

### React

```tsx
import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-react';

export default function UsersIndex({ users }: { users: TableResource }) {
  return <ZonvoirTable table={users} />;
}
```

### Svelte 5

```svelte
<script lang="ts">
  import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();
</script>

<ZonvoirTable table={users} />
```

## Make Correct Design Choices

- Use typed column classes from `Zonvoir\InertiaTable\Columns`: `TextColumn`, `NumericColumn`, `BooleanColumn`, `DateColumn`, `DateTimeColumn`, `BadgeColumn`, `ImageColumn`, `SerialNumberColumn`, and `ActionColumn`.
- Enable sorting or searching explicitly on columns. Confirm relation fields, aliases, and custom callbacks against the installed API before coding.
- Use `mapAs()` for a backend-derived cell value. It changes the serialized data before rendering.
- Use `meta()` for custom serializable frontend metadata.
- Use `Action` definitions for row or bulk operations and `Export` definitions for downloads. Add confirmation and authorization where the operation warrants them.
- Use `PaginationType::Standard`, `PaginationType::Simple`, or `PaginationType::Cursor`; ensure the requested navigation is compatible with the selected paginator.
- Call `->named('unique-name')` for every table when multiple tables share a page.
- Preserve the normalized payload contract. Rows include package metadata such as `_primary_key`, `_column_urls`, `_column_images`, `_selectable`, and `_actions`; do not rename these casually.

## Customize the Frontend Adapter

- Prefer configuration and class options for visual-only changes.
- For individual columns, use Vue scoped slots (`#cell(attribute)`, `#header(attribute)`) or React and Svelte renderer maps (`renderCells`, `renderHeaders`).
- Replace structural slots such as `table`, `thead`, `tbody`, or `row` only when necessary. Preserve valid table HTML, sorting, selection, navigation, sticky-column, loading, and accessibility behavior.
- When handling a custom action event, call its `onFinish()` callback in a `finally` block so loading state always clears.
- Configure Tailwind to scan the installed adapter package so it generates the component utilities.

## Verify Changes

Choose checks that cover the layer changed:

- Consumer application PHP behavior: run the application's focused Pest or PHPUnit tests.
- This package's PHP code: run `composer test`, then `composer lint`.
- Vue adapter code in this repository: from `vue/`, run `npm test`, `npm run typecheck`, and `npm run lint` as appropriate.
- For payload changes, test backend serialization and normalization and rendering in each affected adapter.
- Public API changes require corresponding documentation under `docs/src/content/docs`.

Keep changes compatible with the supported versions of Laravel, Inertia, Tailwind, and the application's frontend framework unless the user explicitly requests a breaking change.
