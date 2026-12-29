---
title: Inline Editing
description: Edit table cells and Kanban card fields in place with validation, authorization, selectable editor types, and Inertia-powered updates.
---

:::tip[Introduced in Zonvoir Table Pro 1.1.0]
Inline Editing requires **Zonvoir Table Pro**. See the [Pro installation and upgrade guide](/getting-started/installation/#upgrade-for-kanban-and-inline-editing) for the matching core and Vue adapter versions.
:::

Inline editing lets users update values directly from a table cell or Kanban card.

The same column configuration powers both views. Validation and authorization remain on the server, while successful updates refresh the table through Inertia so the displayed value stays consistent with your backend data.

For method signatures, serialized payloads, endpoint fields, and frontend events, see the [Inline Editing API Reference](/api/inline-editing/).

## Make a column editable

Call `editable()` on a column and define the validation rules used when its value is updated:

```php
use Zonvoir\InertiaTable\Columns\TextColumn;

public function columns(): array
{
    return [
        TextColumn::make('name', 'Name')
            ->editable()
            ->editRules(['required', 'string', 'max:255']),
    ];
}
```

Users can click the rendered value to edit it. Text, number, and image URL editors are displayed directly in place. Press **Enter** or move focus away to save; press **Escape** to cancel.

## Editor types

Use `editor()` to choose the input appropriate for the value:

| Editor | Behavior |
| --- | --- |
| `text` | In-place text input. |
| `textarea` | Popover with a multi-line input and save button. |
| `number` | In-place numeric input. |
| `boolean` | Toggles the value when clicked. |
| `select` | Searchable option menu. Search appears when more than five options are available. |
| `date` | Date picker. |
| `datetime-local` | Date and time picker. |
| `image-url` | In-place URL input for an image value. |

For example:

```php
use Zonvoir\InertiaTable\Columns\BadgeColumn;
use Zonvoir\InertiaTable\Columns\DateColumn;
use Zonvoir\InertiaTable\Columns\TextColumn;

public function columns(): array
{
    return [
        TextColumn::make('description', 'Description')
            ->editable()
            ->editor('textarea')
            ->editRules(['nullable', 'string', 'max:2000']),

        BadgeColumn::make('status', 'Status')
            ->editable()
            ->editor('select')
            ->editOptions([
                'todo' => 'To do',
                'in_progress' => 'In progress',
                'done' => 'Done',
            ])
            ->editRules(['required', 'in:todo,in_progress,done']),

        DateColumn::make('due_at', 'Due date')
            ->editable()
            ->editor('date')
            ->editRules(['nullable', 'date']),
    ];
}
```

## Select options

Pass value/label pairs to `editOptions()` for a select editor:

```php
TextColumn::make('assignee_id', 'Assignee')
    ->editable()
    ->editor('select')
    ->editOptions(
        User::query()->orderBy('name')->pluck('name', 'id')->all()
    )
    ->editRules(['nullable', 'exists:users,id']);
```

The option value is persisted, while its label is shown in the menu.

## Editing Kanban cards

Kanban uses the same editable column definitions as the table view. Add editable columns to `cardColumns()`, or pass a column definition to the card's title, description, or avatar configuration:

```php
->cardColumns([
    BadgeColumn::make('status', 'Status')
        ->editable()
        ->editor('select')
        ->editOptions([
            'todo' => 'To do',
            'done' => 'Done',
        ])
        ->editRules(['required', 'in:todo,done']),
])
->title(
    TextColumn::make('title', 'Title')
        ->editable()
        ->editRules(['required', 'string', 'max:255'])
)
->description(
    TextColumn::make('description', 'Description')
        ->editable()
        ->editor('textarea')
)
```

See [Kanban Board](/core-concepts/kanban/) for the complete card configuration.

## Update lifecycle

Persisted edits are submitted through Inertia to the configured column update endpoint. The request includes the table class, table name, record identifier, column, source (`table` or `kanban`), and new value.

On success, the page props are refreshed and become the source of truth for the rendered value. Scroll position is preserved during the request.

Set `autoVisit` to `false` when the parent application should own refreshing. In that mode the editor uses a same-origin JSON request and emits `cell-updated` or `card-column-updated` after a successful response.

## Validation errors

The `Table` component reports update failures through `edit-error` (Vue) or `onEditError` (React and Svelte). The editor remains open where applicable. Display the server message in your application, for example in an alert above the table.

<div class="zv-lang-panel" data-zv-lang="vue">

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Table, type TableResource } from '@zonvoir/inertia-table-vue';

defineProps<{ table: TableResource }>();
const editError = ref('');
</script>

<template>
  <p v-if="editError" role="alert">{{ editError }}</p>
  <Table :table="table" @edit-error="editError = $event" />
</template>
```

</div>

<div class="zv-lang-panel" data-zv-lang="react">

```tsx
import { useState } from 'react';
import { Table, type TableResource } from '@zonvoir/inertia-table-react';

export default function UsersIndex({ table }: { table: TableResource }) {
  const [editError, setEditError] = useState('');

  return (
    <>
      {editError && <p role="alert">{editError}</p>}
      <Table table={table} onEditError={setEditError} />
    </>
  );
}
```

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

```svelte
<script lang="ts">
  import { Table, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { table }: { table: TableResource } = $props();
  let editError = $state('');
</script>

{#if editError}
  <p role="alert">{editError}</p>
{/if}
<Table table={table} onEditError={(message) => { editError = message; }} />
```

</div>

Because errors are emitted rather than rendered inside the cell or card, notifications remain consistent across table and Kanban layouts.

## Authorization

Editing authorization is evaluated for each record on the server. A field that is not authorized is rendered as its normal read-only column value, even when the column is otherwise editable.

Always keep update authorization and validation in the table configuration. Frontend editor state improves the user experience but is not a replacement for server-side checks.

## Interaction notes

- Clicking an editor does not trigger the row link, card click, or drag interaction behind it.
- Unchanged values are not submitted.
- Select editors do not submit when the already-selected option is chosen.
- Kanban editor menus lock scrolling to the active card lane.
- The record identifier is resolved from the edit key, primary key, or `id` supplied in the row payload.

