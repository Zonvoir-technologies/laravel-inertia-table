---
title: Frontend Adapter API
description: Reference for the ZonvoirTable component, props, config options, hooks/composables (useTable, useActions), and events across Vue, React, and Svelte.
---

<div class="zv-lang-panel" data-zv-lang="vue">

```ts
import {
  ZonvoirTable,
  normalizeTable,
  useActions,
  useTable,
} from '@zonvoir/inertia-table-vue';
```

`ZonvoirTable`, `Table`, and `InertiaTable` are aliases for the same Vue component.

</div>

<div class="zv-lang-panel" data-zv-lang="react">

```ts
import {
  ZonvoirTable,
  TableConfigurationProvider,
  normalizeTable,
  useActions,
  useTable,
} from '@zonvoir/inertia-table-react';
```

`ZonvoirTable`, `Table`, and `InertiaTable` are aliases for the same React component.

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

```ts
import {
  ZonvoirTable,
  TableConfigurationProvider,
  normalizeTable,
  useActions,
  useTable,
} from '@zonvoir/inertia-table-svelte';
```

`ZonvoirTable`, `Table`, and `InertiaTable` are aliases for the same Svelte 5 component.

</div>

## Component props

```ts
type TableProps<T extends TableRow> = {
  table?: TableResource<T> | TableDefinition<T>;
  loading?: boolean;
  showColumnToggle?: boolean;
  selectable?: boolean;
  autoVisit?: boolean;
  searchDebounce?: number;
  config?: TableConfiguration;
};
```

| Prop | Default | Description |
| --- | --- | --- |
| `table` | -- | Laravel table payload or a normalized definition. |
| `loading` | `false` | Shows the loading state. |
| `showColumnToggle` | `true` | Shows the toggleable-columns control. |
| `selectable` | `true` | Enables row selection when the payload permits it. |
| `autoVisit` | `true` | Performs Inertia navigation for payload URLs. |
| `searchDebounce` | `300` | Debounce delay for search events, in milliseconds. |
| `config` | -- | Per-instance visual and label configuration. |

<div class="zv-lang-panel" data-zv-lang="react svelte">

React and Svelte also support scoped configuration via `<TableConfigurationProvider config={...}>...</TableConfigurationProvider>` as well as `reorderable`, `filterBreakpoint`, `defaultView`, `filterComponents`, `slots`, and `render*` props.

</div>

## Component events & callbacks

<div class="zv-lang-panel" data-zv-lang="vue">

```vue
<ZonvoirTable
  :table="users"
  @row-click="(row, column, event) => {}"
  @cell-click="({ row, column, value, event }) => {}"
  @search-change="(value) => {}"
  @per-page-change="(value) => {}"
  @page-click="(url) => {}"
  @retry="reload"
/>
```

</div>

<div class="zv-lang-panel" data-zv-lang="react">

```tsx
<ZonvoirTable
  table={users}
  onRowClick={(row, column, event) => {}}
  onCellClick={({ row, column, value, event }) => {}}
  onSearchChange={(value) => {}}
  onPerPageChange={(value) => {}}
  onPageClick={(url) => {}}
  onRetry={reload}
/>
```

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

```svelte
<ZonvoirTable
  table={users}
  onRowClick={(row, column, event) => {}}
  onCellClick={({ row, column, value, event }) => {}}
  onSearchChange={(value) => {}}
  onPerPageChange={(value) => {}}
  onPageClick={(url) => {}}
  onRetry={reload}
/>
```

</div>

All adapters also export `useTable`, `useActions`, `normalizeTable`, `visitUrl`, and table configuration helpers. Exported types include `TableResource`, `TableDefinition`, `TableRow`, `TableColumn`, `TableAction`, `TablePagination`, `TableSorting`, `TableState`, and `ImageConfig`.

## Pro frontend API

:::tip[Zonvoir Table Pro Feature]
The Vue, React, and Svelte adapters include the UI needed to render Pro payloads, but these components require the optional paid backend package to supply configuration, authorization, and data. There is no separate Pro npm package.
:::

Pro-related exports include `ActiveFilters`, `KanbanBoard`, `KanbanCard`, `KanbanColumn`, `KanbanViewSwitcher`, `TableFilterButton`, `TableFilterDrawer`, `TableFilterHeader`, `TableFilterPanel`, `useColumnPersistence`, `useKanban`, and `useTableFilters` (imported from `@zonvoir/inertia-table-vue`, `@zonvoir/inertia-table-react`, or `@zonvoir/inertia-table-svelte`). React and Svelte also export `EditableValue`.

`ZonvoirTable` emits additional events (or invokes callback props in React/Svelte) when the corresponding Pro feature is active:

| Feature | Vue Events | React / Svelte Callback Props |
| --- | --- | --- |
| Filters | `filter-change` | `onFilterChange` |
| Column persistence | `reorder` | `onReorder` |
| Inline editing | `cell-updated`, `card-column-updated`, `edit-error` | `onCellUpdated`, `onCardColumnUpdated`, `onEditError` |
| Kanban | `view-change`, `card-move`, `card-reorder`, `card-click`, `card-column-click`, `column-reorder`, `kanban-error` | `onViewChange`, `onCardMove`, `onCardReorder`, `onCardClick`, `onCardColumnClick`, `onColumnReorder`, `onKanbanError` |

See the focused [Filters API](/api/filters/), [Column Reordering API](/api/column-reordering/), [Inline Editing API](/api/inline-editing/), and [Kanban API](/api/kanban/) references for their complete contracts.
