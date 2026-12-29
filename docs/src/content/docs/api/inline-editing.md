---
title: Inline Editing API Reference
description: PHP and frontend API reference for editable Zonvoir Table columns, editor payloads, update requests, validation errors, and table and Kanban integration.
---

:::tip[Introduced in Zonvoir Table Pro 1.1.0]
See the [Pro installation and upgrade guide](/getting-started/installation/#upgrade-for-kanban-and-inline-editing) for the matching core and Vue adapter versions.
:::

Inline editing is configured on column definitions and works in both table cells and Kanban card fields. See [Inline Editing](/core-concepts/inline-editing/) for task-oriented examples.

## PHP column methods

The following fluent methods configure an editable column:

<div class="api-methods">
  <details class="api-method" name="api-methods">
    <summary><code>editable()</code></summary>
    <div class="api-method-body">
      <p>Enable inline editing for the column. The backend serializes editor metadata for records that the current user is authorized to update.</p>
      <pre><code>TextColumn::make('name')->editable()</code></pre>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>editor()</code></summary>
    <div class="api-method-body">
      <p>Select the frontend editor. Supported built-in values are <code>text</code>, <code>textarea</code>, <code>number</code>, <code>boolean</code>, <code>select</code>, <code>date</code>, <code>datetime-local</code>, and <code>image-url</code>.</p>
      <pre><code>TextColumn::make('description')->editable()->editor('textarea')</code></pre>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>editOptions()</code></summary>
    <div class="api-method-body">
      <p>Set the value/label options used by a <code>select</code> editor. Options may be supplied as an associative array such as <code>['draft' =&gt; 'Draft']</code>.</p>
      <pre><code>BadgeColumn::make('status')
    ->editable()
    ->editor('select')
    ->editOptions(['draft' => 'Draft', 'done' => 'Done'])</code></pre>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>editRules()</code></summary>
    <div class="api-method-body">
      <p>Define the Laravel validation rules applied to the submitted <code>value</code>. Validation failures are returned through Inertia's error bag.</p>
      <pre><code>TextColumn::make('name')
    ->editable()
    ->editRules(['required', 'string', 'max:255'])</code></pre>
    </div>
  </details>
</div>

## Editor types

| Value | Frontend control | Save behavior |
| --- | --- | --- |
| `text` | In-place text input | Enter or blur |
| `number` | In-place number input | Enter or blur |
| `image-url` | In-place URL input | Enter or blur |
| `textarea` | Popover textarea | Save button or Ctrl/Command + Enter |
| `select` | Option menu | Selecting a different option |
| `boolean` | Direct toggle | Click or keyboard activation |
| `date` | Date picker | Date change |
| `datetime-local` | Date and time picker | Date/time change |

The select menu adds a search input when more than five options are serialized.

## Serialized column editor

Editor configuration is represented by the following frontend shape:

```ts
type ColumnEditor = {
  enabled: boolean;
  authorized?: boolean;
  type: 'text' | 'textarea' | 'number' | 'boolean'
    | 'select' | 'date' | 'datetime-local' | 'image-url' | string;
  options?: ColumnEditorOption[] | Record<string, TableMetaPrimitive> | TableMetaPrimitive[];
  persisted?: boolean;
  endpoint?: string;
  emit?: string | null;
  width?: number;
};

type ColumnEditorOption = {
  value: string | number | boolean | null | undefined;
  label: string;
};
```

The column-level default is available as `column.editor`. Record-specific configuration is available in `row._column_editing[columnAttribute]` and takes precedence over the column default. Kanban cards use the same `_column_editing` map.

When `authorized` is `false`, the adapter renders the regular read-only value. A persisted editor also requires both `persisted: true` and an `endpoint`.

## Row and card metadata

The adapter resolves the record identifier in this order:

1. `_edit_key`
2. `_primary_key`
3. `id`

Relevant row metadata:

```ts
type EditableRowMetadata = {
  id?: string | number | null;
  _primary_key?: string | number | null;
  _edit_key?: string | number | null;
  _column_editing?: Record<string, ColumnEditor>;
};
```

## Update endpoint

Persisted edits use an Inertia `POST` visit to the endpoint supplied by the editor payload. The request data has this shape:

```ts
type InlineEditRequest = {
  table: string;
  name: string | null;
  id: string | number;
  column: string;
  source: 'table' | 'kanban';
  value: unknown;
};
```

| Field | Description |
| --- | --- |
| `table` | Fully qualified table class from table metadata. |
| `name` | Optional table instance name. |
| `id` | Resolved edit key, primary key, or row/card ID. |
| `column` | Column attribute being updated. |
| `source` | Layout that initiated the update: `table` or `kanban`. |
| `value` | New editor value. |

With the default `autoVisit` setting, the visit uses `preserveScroll: true` and `preserveState: false`. A successful response refreshes the Inertia page props; refreshed server data is the source of truth rather than an optimistic local mutation.

When the parent `Table` or `KanbanBoard` uses `autoVisit="false"`, the editor sends a same-origin JSON `POST` instead. A successful response emits `cell-updated` or `card-column-updated` so the parent can retain the local value and refresh any related data itself.

## Validation response

Return validation failures in the Inertia error bag under `value`:

```json
{
  "value": "The Name field must not be greater than 255 characters."
}
```

Both a string and an array of strings are accepted by the adapter. The first available message is emitted through `edit-error`. If no `value` message is present, the adapter emits `Unable to update this value.`

## Frontend events & callbacks

### `Table` / `ZonvoirTable`

| Vue Event | React / Svelte Prop | Payload | Description |
| --- | --- | --- | --- |
| `edit-error` | `onEditError` | `string` | Validation or update failure message from either table or Kanban editing. |
| `cell-click` | `onCellClick` | `CellClickPayload` | Interaction forwarded by a non-persisted or event-based table editor. |
| `card-column-click` | `onCardColumnClick` | `KanbanCardColumnClickPayload` | Interaction forwarded by a non-persisted or event-based Kanban field. |
| `cell-updated` | `onCellUpdated` | `CellUpdatedPayload` | Successful JSON table edit when `autoVisit` is disabled. |
| `card-column-updated` | `onCardColumnUpdated` | `CardColumnUpdatedPayload` | Successful JSON Kanban edit when `autoVisit` is disabled. |

<div class="zv-lang-panel" data-zv-lang="vue">

```vue
<ZonvoirTable
  :table="table"
  @edit-error="message => toast.error(message)"
/>
```

</div>

<div class="zv-lang-panel" data-zv-lang="react">

```tsx
<ZonvoirTable
  table={table}
  onEditError={(message) => toast.error(message)}
/>
```

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

```svelte
<ZonvoirTable
  table={table}
  onEditError={(message) => toast.error(message)}
/>
```

</div>

Persisted successful edits use refreshed Inertia props by default. With `autoVisit="false"`, applications should handle the update event and reconcile any server-computed fields returned by their own refresh flow.

## Kanban integration

Editable definitions can be supplied through `cardColumns()` or as column instances passed to the Kanban `title()`, `description()`, and `avatar()` methods. The Kanban adapter sets `source: 'kanban'`, prevents editor interactions from starting card drag/click behavior, and constrains editor popover scroll locking to the active lane.

## Security contract

- Authorize each record and column on the server.
- Validate the submitted `value` with `editRules()` or equivalent server-side rules.
- Resolve the table and record from trusted backend configuration rather than accepting arbitrary client class or column names.
- Treat `authorized`, `enabled`, and other serialized flags as presentation metadata, not as security enforcement.
- Mutation endpoints must be same-origin, and user-editable image URLs must use a supported image URL scheme.

