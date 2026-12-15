---
title: Table Icon Configuration & Overrides
description: Customize built-in Vue, React, and Svelte table icons.
---

Use `icons` to replace icons used by search, sorting, pagination, column controls, and error states. This differs from [Icons](/core-concepts/icons/), which documents icons defined in PHP table actions and empty states.

## Global defaults

<div class="zv-lang-panel" data-zv-lang="vue">

~~~ts
import { configureTable } from '@zonvoir/inertia-table-vue';
configureTable({ icons: { search: 'lucide:search', nextPage: 'lucide:chevron-right' } });
~~~

## Per-table icons

~~~vue
<ZonvoirTable :table='orders' :config='{ icons: { export: "lucide:download" } }' />
~~~

Values can be Iconify identifiers or Vue components. Supplied keys merge with the defaults.

</div>

<div class="zv-lang-panel" data-zv-lang="react">

~~~ts
import { configureTable } from '@zonvoir/inertia-table-react';
configureTable({ icons: { search: 'lucide:search', nextPage: 'lucide:chevron-right' } });
~~~

## Per-table icons

~~~tsx
<ZonvoirTable table={orders} config={{ icons: { export: 'lucide:download' } }} />
~~~

Values can be Iconify identifiers or React components. Supplied keys merge with the defaults.

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

~~~ts
import { configureTable } from '@zonvoir/inertia-table-svelte';
configureTable({ icons: { search: 'lucide:search', nextPage: 'lucide:chevron-right' } });
~~~

## Per-table icons

~~~svelte
<ZonvoirTable table={orders} config={{ icons: { export: 'lucide:download' } }} />
~~~

Values can be Iconify identifiers or Svelte components. Supplied keys merge with the defaults.

</div>

## Complete icon reference

These are every built-in icon key and its current default from `tableConfig`.

Keys marked **Pro** are used when their paid filter, column-reordering, or Kanban feature is active. They remain configurable through the shared frontend adapters.

| Key | Default icon | Used by |
| --- | --- | --- |
| actions | heroicons:ellipsis-vertical | Actions menu trigger |
| columns | heroicons:eye | Column-toggle trigger |
| error | heroicons:exclamation-triangle | Default table error state |
| export | heroicons:arrow-down-tray | Export control |
| firstPage | fontisto:angle-dobule-left | First pagination button |
| hide | heroicons:eye-slash | Hide-column action |
| lastPage | fontisto:angle-dobule-right | Last pagination button |
| loading | null | Loading state; the adapter uses its built-in spinner |
| nextPage | fontisto:angle-right | Next pagination button |
| previousPage | fontisto:angle-left | Previous pagination button |
| retry | heroicons:arrow-path | Retry action in an error state |
| search | heroicons:magnifying-glass | Search input |
| sort | heroicons:chevron-up-down | Unsorted column header |
| sortAscending | heroicons:arrow-up | Ascending column header |
| sortDescending | heroicons:arrow-down | Descending column header |
| stick | heroicons:lock-closed | Make-column-sticky action |
| unstick | heroicons:lock-open | Unstick-column action |
| dragHandle | akar-icons:drag-vertical | **Pro:** Column reordering grip handle in toggle columns menu |
| filter | heroicons:funnel | **Pro:** Filter toggle button |
| filterChevron | heroicons:chevron-down | **Pro:** Filter dropdown chevron |
| filterClose | heroicons:x-mark | **Pro:** Close filter drawer or panel |
| filterRemove | heroicons:x-mark | **Pro:** Remove active filter tag |
| filterAdd | heroicons:plus | **Pro:** Add condition button |
| calendar | heroicons:calendar | **Pro:** Date filter or editor input |
| clock | heroicons:clock | **Pro:** Time selection in a date filter or editor |
| check | heroicons:check | **Pro:** Active filter or editor selection |
| viewTable | heroicons:table-cells | **Pro:** Switch from Kanban to table view |
| viewKanban | heroicons:view-columns | **Pro:** Switch from table to Kanban view |
| cardDragHandle | null | **Pro:** Optional Kanban card drag handle |
| columnDragHandle | null | **Pro:** Optional Kanban lane drag handle |
| cardActionMenu | heroicons:ellipsis-vertical | **Pro:** Kanban card action menu |
| loadMore | heroicons:arrow-down | **Pro:** Manual Kanban card pagination |

Set `loading` to `null` when you only want the built-in spinner. The other keys accept an Iconify `collection:name` string or a framework component.

Use [Translations](/advanced/translations/) to customize the text that accompanies these controls.
