---
title: Template Refs & Table Methods
description: Control a ZonvoirTable component imperatively across Vue, React, and Svelte.
---

Attach a ref or component binding to `ZonvoirTable` to access its public table API. This is useful for custom search controls, external pagination, column tools, and bulk-action buttons that live outside the default table markup.

## Basic usage

<div class="zv-lang-panel" data-zv-lang="vue">

~~~vue
<script setup lang='ts'>
import { ref } from 'vue';
import { ZonvoirTable } from '@zonvoir/inertia-table-vue';

const tableRef = ref<InstanceType<typeof ZonvoirTable> | null>(null);
const clearSearch = () => tableRef.value?.setSearch('');
</script>

<template>
  <button type='button' @click='clearSearch'>Clear search</button>
  <ZonvoirTable ref='tableRef' :table='employees' />
</template>
~~~

The ref is `null` until the component is mounted. Use optional chaining, or access it after mount.

</div>

<div class="zv-lang-panel" data-zv-lang="react">

~~~tsx
import { useRef } from 'react';
import { ZonvoirTable, type TableRef, type TableResource } from '@zonvoir/inertia-table-react';

export default function EmployeesIndex({ employees }: { employees: TableResource }) {
  const tableRef = useRef<TableRef>(null);
  const clearSearch = () => tableRef.current?.setSearch('');

  return (
    <>
      <button type="button" onClick={clearSearch}>Clear search</button>
      <ZonvoirTable ref={tableRef} table={employees} />
    </>
  );
}
~~~

The ref is `null` until the component is mounted. Use optional chaining on `tableRef.current`.

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

~~~svelte
<script lang="ts">
  import { ZonvoirTable, type TableRef, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { employees }: { employees: TableResource } = $props();
  let tableRef = $state<TableRef>();

  const clearSearch = () => tableRef?.setSearch('');
</script>

<button type="button" onclick={clearSearch}>Clear search</button>
<ZonvoirTable bind:this={tableRef} table={employees} />
~~~

Access methods after mount using optional chaining on `tableRef`.

</div>

## Table methods

| Method | Description |
| --- | --- |
| `setSearch(value)` | Sets the search term and, when `autoVisit` is enabled, reloads the table. |
| `setPerPage(value)` | Changes the page size. |
| `setSort(column, direction)` | Sorts by a column attribute, or clears sorting when `column` is `null`. |
| `toggleColumn(column)` | Toggles a column by attribute or column object. |
| `toggleColumnVisibility(column)` | Alias for toggling column visibility. |
| `setColumnSticky(column, sticky)` | Sets whether a column is sticky. |
| `makeSticky(column)` | Makes a column sticky. |
| `removeSticky(column)` | Removes sticky positioning from a column. |
| `reorderColumns(order)` | Updates the local column order, even when `autoVisit` is enabled. |
| `putState(state)` | Applies search, page size, sort, column visibility, and sticky-column state. |
| `toggleItem(key)` | Toggles a selected row; pass `*` to select or clear the current page. |
| `clearSelection()` | Clears selected rows and returns to page selection mode. |
| `performAction(action, keys)` | Runs a row or bulk action. |

With `autoVisit` enabled, methods that change query parameters, such as `setSearch`, `setPerPage`, and `setSort`, perform an Inertia visit. To save a column order applied with `reorderColumns`, call `persistColumnOrder(order)` from [useColumnPersistence](/api/column-reordering/#frontend-hook-usecolumnpersistence) on a table with persistence enabled.

## Reactive state

<div class="zv-lang-panel" data-zv-lang="vue">

Read these exposed refs from `tableRef.value`. Vue unwraps them automatically in templates.

</div>

<div class="zv-lang-panel" data-zv-lang="react">

Read these exposed properties directly from `tableRef.current`.

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

In Svelte 5, `TableRef` exposes getter functions (`getRows()`, `getColumns()`, `getVisibleColumns()`, `getHideableColumns()`, `getPagination()`, `getSorting()`, `getSearch()`, `getSelectedItems()`, `getSelectedRows()`, `getHasBulkActions()`, `getHasSelectableRows()`, `getAllItemsAreSelected()`, `getIsNavigating()`, `getIsPerformingAction()`, `getState()`, `getActiveView()`, `getAvailableViews()`, `getHasFilters()`, `getIsFiltersOpen()`, `getIsLargeScreen()`).

</div>

| Vue / React Property | Svelte Getter | Description |
| --- | --- | --- |
| `rows` | `getRows()` | Current page rows. |
| `columns` / `visibleColumns` / `hideableColumns` | `getColumns()` / `getVisibleColumns()` / `getHideableColumns()` | All normalized columns, rendered columns, and toggleable columns. |
| `pagination` | `getPagination()` | Current pagination data and links. |
| `sorting` | `getSorting()` | Active sort column and direction. |
| `search` | `getSearch()` | Current search term. |
| `selectedItems` / `selectedRows` | `getSelectedItems()` / `getSelectedRows()` | Selected row keys. |
| `hasBulkActions` / `hasSelectableRows` | `getHasBulkActions()` / `getHasSelectableRows()` | Whether bulk actions or selectable rows are available. |
| `allItemsAreSelected` | `getAllItemsAreSelected()` | Whether every selectable row on this page is selected. |
| `isNavigating` | `getIsNavigating()` | Whether the table is loading data. |
| `isPerformingAction` | `getIsPerformingAction()` | Whether an action request is in progress. |
| `state` | `getState()` | The internal normalized table state. |
