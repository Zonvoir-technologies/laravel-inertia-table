---
title: API Reference Index
description: Complete PHP namespace and class index for Zonvoir Table, including Table, Column, Action, Export, Builders, and Enums.
---

Use this index to jump from namespaces to focused reference pages. The layout is inspired by generated PHP API indexes while staying hand-written and scoped to the public surface that exists today.

:::note[Core and Pro namespaces]
`Zonvoir\InertiaTable` is the free, open-source package. Namespaces beginning with `Zonvoir\InertiaTablePro` belong to the optional paid package and require the [Pro installation steps](/getting-started/installation/#install-zonvoir-table-pro-paid).
:::

## Zonvoir\InertiaTable

<ul class="api-list">
  <li><a href="/api/actions-reference/"><code>Action</code><span>Row and bulk action metadata.</span></a></li>
  <li><a href="/api/exports/"><code>Export</code><span>Download, queued, filtered, and selected-row export metadata.</span></a></li>
  <li><a href="/api/configuration/#image"><code>Image</code><span>Image/avatar metadata.</span></a></li>
  <li><a href="/api/configuration/#paginationconfiguration"><code>PaginationConfiguration</code><span>Pagination defaults and normalization.</span></a></li>
  <li><a href="/api/configuration/#tablestate"><code>TableState</code><span>Normalized request and default state.</span></a></li>
  <li><a href="/api/table/"><code>Table</code><span>Backend table definition base class.</span></a></li>
  <li><a href="/api/configuration/#url"><code>Url</code><span>Navigation and Inertia metadata.</span></a></li>
</ul>

## Zonvoir\InertiaTable\Columns

<ul class="api-list">
  <li><a href="/api/column/"><code>Column</code><span>Base column API.</span></a></li>
  <li><a href="/core-concepts/columns/#actioncolumn"><code>ActionColumn</code><span>Action column type.</span></a></li>
  <li><a href="/core-concepts/columns/#badgecolumn"><code>BadgeColumn</code><span>Badge column type.</span></a></li>
  <li><a href="/core-concepts/columns/#booleancolumn"><code>BooleanColumn</code><span>Boolean column type.</span></a></li>
  <li><a href="/core-concepts/columns/#datecolumn"><code>DateColumn</code><span>Date column type.</span></a></li>
  <li><a href="/core-concepts/columns/#datetimecolumn"><code>DateTimeColumn</code><span>Date-time column type.</span></a></li>
  <li><a href="/core-concepts/columns/#imagecolumn"><code>ImageColumn</code><span>Image column type.</span></a></li>
  <li><a href="/core-concepts/columns/#numericcolumn"><code>NumericColumn</code><span>Numeric column type.</span></a></li>
  <li><a href="/core-concepts/columns/#serialnumbercolumn"><code>SerialNumberColumn</code><span>Pagination-aware row number column.</span></a></li>
  <li><a href="/core-concepts/columns/#textcolumn"><code>TextColumn</code><span>Text column type.</span></a></li>
</ul>

## Builders And Support

<ul class="api-list">
  <li><a href="/api/builders/"><code>TableQueryBuilder</code><span>Search and sort coordination.</span></a></li>
  <li><a href="/api/builders/"><code>TablePayloadBuilder</code><span>Payload construction.</span></a></li>
  <li><a href="/api/builders/"><code>TablePaginationBuilder</code><span>Paginator execution.</span></a></li>
  <li><a href="/api/payload/"><code>Payload Shape</code><span>Normalized Inertia table transport structure.</span></a></li>
  <li><a href="/api/frontend-api/"><code>ZonvoirTable</code><span>Vue, React, and Svelte adapter export.</span></a></li>
</ul>

## Zonvoir\InertiaTablePro\Concerns

<span class="zv-pro-tag">★ Pro</span>

<ul class="api-list">
  <li><a href="/api/kanban/"><code>HasKanban</code><span>Kanban configuration, view switching, lane pagination, and card mutations.</span></a></li>
  <li><a href="/api/inline-editing/"><code>Inline Editing</code><span>Editable column configuration, update transport, and frontend event contract.</span></a></li>
  <li><a href="/api/column-reordering/"><code>HasColumnPersistence</code><span>User preference column ordering and persistence trait.</span></a></li>
  <li><a href="/api/column-reordering/#php-service-tablepreferenceservice"><code>TablePreferenceService</code><span>Backend preference persistence service.</span></a></li>
  <li><a href="/api/column-reordering/#frontend-hook-usecolumnpersistence"><code>useColumnPersistence</code><span>Column persistence hook / composable.</span></a></li>
</ul>

## Zonvoir\InertiaTablePro\Filters

<span class="zv-pro-tag">★ Pro</span>

<ul class="api-list">
  <li><a href="/api/filters/"><code>Filter</code><span>Base filter definition API.</span></a></li>
  <li><a href="/api/filters/#textfilter"><code>TextFilter</code><span>Text column filtering.</span></a></li>
  <li><a href="/api/filters/#numericfilter"><code>NumericFilter</code><span>Numeric column filtering.</span></a></li>
  <li><a href="/api/filters/#setfilter-methods"><code>SetFilter</code><span>Set and dropdown column filtering.</span></a></li>
  <li><a href="/api/filters/#datefilter-methods"><code>DateFilter</code><span>Date column filtering.</span></a></li>
  <li><a href="/api/filters/#datetimefilter"><code>DateTimeFilter</code><span>Date-time column filtering.</span></a></li>
  <li><a href="/api/filters/#booleanfilter"><code>BooleanFilter</code><span>Boolean column filtering.</span></a></li>
</ul>

## Enums

<ul class="api-list">
  <li><a href="/api/enums/#buttonvariant"><code>ButtonVariant</code></a></li>
  <li><a href="/api/filters/#clause--comparator-enum"><code>Clause</code></a></li>
  <li><a href="/api/filters/#clause--comparator-enum"><code>Comparator</code></a></li>
  <li><a href="/api/enums/#direction"><code>Direction</code></a></li>
  <li><a href="/api/enums/#httpmethod"><code>HttpMethod</code></a></li>
  <li><a href="/api/enums/#imageposition"><code>ImagePosition</code></a></li>
  <li><a href="/api/enums/#imagesize"><code>ImageSize</code></a></li>
  <li><a href="/api/enums/#paginationtype"><code>PaginationType</code></a></li>
  <li><a href="/api/enums/#tablecolor"><code>TableColor</code></a></li>
  <li><a href="/api/enums/#badgevariant"><code>BadgeVariant</code></a></li>
  <li><a href="/api/enums/#columnalignment"><code>ColumnAlignment</code></a></li>
</ul>
