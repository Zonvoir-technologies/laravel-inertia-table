---
title: TypeScript Types & Adapter Definitions
description: TypeScript interface and type definitions exported by the Vue, React, and Svelte adapters for type-safe components and props.
---

Each frontend adapter exports its full table payload and component types:

<div class="zv-lang-panel" data-zv-lang="vue">

```ts
import type {
  TableAction,
  TableColumn,
  TableDefinition,
  TableResource,
  TableRow,
} from '@zonvoir/inertia-table-vue';
```

</div>

<div class="zv-lang-panel" data-zv-lang="react">

```ts
import type {
  TableAction,
  TableColumn,
  TableDefinition,
  TableProps,
  TableRef,
  TableResource,
  TableRow,
  TableSlots,
} from '@zonvoir/inertia-table-react';
```

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

```ts
import type {
  TableAction,
  TableColumn,
  TableDefinition,
  TableProps,
  TableRef,
  TableResource,
  TableRow,
  TableSlots,
} from '@zonvoir/inertia-table-svelte';
```

</div>

## Core payload types

```ts
type TableResource<T extends TableRow = TableRow> = {
  columns?: Array<Partial<TableColumn>>;
  rows?: T[];
  results?: PaginatedResults<T> | T[];
  state?: TableState;
  pagination?: boolean | Partial<TablePagination>;
  actions?: TableAction[];
  exports?: TableExport[];
};

type TableDefinition<T extends TableRow = TableRow> = {
  name: string;
  columns: TableColumn[];
  rows: T[];
  pagination: TablePagination;
  sorting: TableSorting;
  search: string;
};
```

Use `TableResource` for the serialized Laravel payload. `TableDefinition` is the normalized form used internally by the adapter.

## Row and column metadata

```ts
type TableRow = {
  id?: string | number;
  _primary_key?: string | number | null;
  _url?: string | TableUrl | null;
  _actions?: TableAction[] | string | null;
  _selectable?: boolean;
};

type TableColumn = {
  attribute: string;
  label: string;
  sortable: boolean;
  toggleable: boolean;
  visible: boolean;
  alignment: 'left' | 'center' | 'right' | string;
  meta: TableMeta;
};
```

`TableAction`, `TablePagination`, `TableSorting`, `TableUrl`, and `ImageConfig` describe their respective serialized metadata. Import them when typing custom cells, links, actions, or payload transforms.