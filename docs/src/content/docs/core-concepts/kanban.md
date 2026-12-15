---
title: Kanban Board & View Switcher
description: Interactive Kanban board view for Laravel and Inertia with column swimlanes, drag-and-drop cards, typed column components, and pagination.
---

:::tip[Zonvoir Table Pro Feature]
Kanban Board is a premium capability included with **Zonvoir Table Pro**. It provides interactive board views, per-column swimlanes, seamless Table/Kanban view switching, card-level column components, drag-and-drop mutations, and per-column pagination.
:::

Zonvoir Table allows users to view and manage Eloquent records as an interactive, drag-and-drop Kanban board alongside the standard data table. Users can switch between Table and Kanban views on the fly, with their active view mode synchronized in URL query parameters.

---

## Key Features

- **Seamless View Switching**: Toggle between Table and Kanban layouts with the built-in view switcher toolbar button.
- **Visual Swimlanes**: Group records into dedicated status, category, or workflow columns using `KanbanColumn`.
- **Drag-and-Drop Card Movement**: Drag cards between columns with immediate visual feedback, optimistic updates, and automatic rollback on failure.
- **Card-Level Column Components**: Render card fields using the exact same rich column components as the table (`BadgeColumn`, `NumericColumn`, `BooleanColumn`, `ImageColumn`, `TextColumn`).
- **Clean, Clutter-Free Cards**: Whole card drag interactions without wasted space from persistent grip icons, and a unified 3-dot action menu combining Table row actions with keyboard/mobile accessible movement options.
- **Smart Data Deduplication**: Automatically omits redundant data (such as repeating the column name or duplicating the card title).
- **Per-Column Pagination**: Scalable data loading that paginates cards independently within each column.
- **Configurable Loading**: Automatically load the next lane page on scroll by default, or render a manual load-more button.
- **Transactional & Secure**: Built-in authorization callbacks, tenant scoping, transition validation, and transaction rollbacks.

---

## Installation & Setup

### Enabling Kanban in Table Classes

To activate Kanban capabilities on your table, use either the `HasKanban` trait or `HasProFeatures` (which bundles all Pro traits):

| Trait | Best For | What it Includes |
| --- | --- | --- |
| `HasKanban` | Tables needing **only Kanban** | Standalone Kanban engine, view switching, mutation endpoints |
| `HasProFeatures` | Tables needing **all Pro capabilities** | Includes `HasKanban` + `HasFilters` + `HasColumnPersistence` |

---

## Adding a Kanban Board to a Table

Define the Kanban board on your table class by using the trait and implementing the `kanban()` method:

```php
namespace App\Tables;

use App\Models\Employee;
use Zonvoir\InertiaTable\Columns\BadgeColumn;
use Zonvoir\InertiaTable\Columns\BooleanColumn;
use Zonvoir\InertiaTable\Columns\NumericColumn;
use Zonvoir\InertiaTable\Columns\TextColumn;
use Zonvoir\InertiaTable\Table;
use Zonvoir\InertiaTablePro\Concerns\HasKanban;
use Zonvoir\InertiaTablePro\Enums\TableView;
use Zonvoir\InertiaTablePro\Kanban\Kanban;
use Zonvoir\InertiaTablePro\Kanban\KanbanColumn;

class EmployeesTable extends Table
{
    use HasKanban; // <-- Enables Kanban capabilities

    protected ?string $resource = Employee::class;

    // Optional: Allow both Table & Kanban, with Kanban as default
    protected ?TableView $tableView = TableView::Both;
    protected ?TableView $defaultTableView = TableView::Kanban;

    public function kanban(): ?Kanban
    {
        return Kanban::make()
            ->groupBy('department')
            ->columns([
                KanbanColumn::make('People', 'People'),
                KanbanColumn::make('Support', 'Support'),
                KanbanColumn::make('Finance', 'Finance'),
                KanbanColumn::make('Product', 'Product'),
            ])
            ->title('first_name')
            ->description('employeeProfile.address.city')
            ->cardColumns([
                BadgeColumn::make('status', 'Status')
                    ->icons(['active' => 'heroicons:check-circle', 'inactive' => 'heroicons:x-circle'])
                    ->colors(['active' => 'green', 'inactive' => 'red']),
                NumericColumn::make('salary', 'Salary')
                    ->prefix('$')
                    ->thousandsSeparator(','),
                BooleanColumn::make('is_remote', 'Remote'),
            ])
            ->draggable()
            ->reorderable();
    }
}
```

## Pagination Mode

Kanban lanes use infinite scrolling by default. As a user nears the bottom of a lane, the frontend adapter requests the next page through the existing Inertia visit and merges the returned cards into that lane.

```php
Kanban::make()
    ->groupBy('status')
    ->paginationMode('infinite'); // Default
```

Use a button when automatic loading is not appropriate:

```php
Kanban::make()
    ->groupBy('status')
    ->paginationMode('load-more');
```

Each lane remains independently paginated through the table's nested `kanban[columns][<column>][page]` query parameter. This is intentionally implemented on the existing Kanban payload rather than Inertia's `<InfiniteScroll>` component, which expects one top-level paginator prop and cannot directly represent multiple nested lane paginators.

---

## Column Header Metric

Kanban headers render the backend-provided `column.metric`. It contains the card count by default, or it can be replaced with an aggregate such as total task points:

```php
Kanban::make()
    ->groupBy('status')
    ->columns($this->kanbanColumns())
    ->columnMetric('points', 'sum');
```

The backend calculates the metric from the complete filtered lane query, so pagination does not produce partial totals. Supported aggregates are `sum`, `average`, `min`, and `max`. The frontend adapter treats this value as backend-owned and does not infer or recalculate it from the currently loaded cards. Card moves use an Inertia POST by default, matching inline editing: the controller redirects back and the refreshed page props immediately supply the updated metrics while preserving scroll. Set `autoVisit` to `false` to use the JSON transport and manage refreshing from the parent application.

---

## Configuring Available Views

You can configure whether a table supports Table-only, Kanban-only, or both view modes using the `TableView` enum:

```php
use Zonvoir\InertiaTablePro\Enums\TableView;

class ProjectsTable extends Table
{
    use HasKanban;

    // Configure available views: Both, Kanban, or Table
    protected ?TableView $tableView = TableView::Both;

    // Configure initial default view
    protected ?TableView $defaultTableView = TableView::Both;
}
```

### TableView Modes

| Mode | Behavior | View Switcher Shown? |
| --- | --- | --- |
| `TableView::Both` | User can switch between Table and Kanban views | Yes (in table toolbar) |
| `TableView::Kanban` | Table renders exclusively in Kanban view | No |
| `TableView::Table` | Table renders exclusively as standard data table | No |

You can also set these fluently on table instances:

```php
$table->viewMode(TableView::Both)->defaultView(TableView::Kanban);
```

---

## Card Columns & Rich Components

Kanban cards in Zonvoir Table leverage the exact same column system as table cells. Declare card fields with `cardColumns()`:

Eager-load every relation used by `title()`, `description()`, `avatar()`, or `cardColumns()` in the table query. Dot-notation attributes and resolver closures are evaluated for each card and cannot automatically infer the required Eloquent relations.

```php
->cardColumns([
    BadgeColumn::make('status', 'Status')
        ->icons(['active' => 'heroicons:check-circle', 'inactive' => 'heroicons:x-circle'])
        ->colors(['active' => 'green', 'inactive' => 'red']),
    NumericColumn::make('salary', 'Salary')
        ->prefix('$')
        ->thousandsSeparator(','),
    BooleanColumn::make('is_remote', 'Remote'),
])
```

### Column Component Rendering on Cards

| Column Class | Card Rendering Behavior |
| --- | --- |
| `BadgeColumn` | Renders a styled badge with configured colors, icons, and label mappings (`mapAs`). |
| `NumericColumn` | Formats numbers with configured precision, prefixes, suffixes, and separators (e.g. `Salary: $4,500`). |
| `BooleanColumn` | Renders true/false indicators or icons (e.g. `Remote task`). |
| `ImageColumn` | Renders avatars or thumbnail images directly. |
| `TextColumn` / `DateColumn` | Renders formatted text or localized dates with clean attribute labels. |

### Editable title, description, and assignee

Pass column definitions when a card's primary display fields should be editable inline. Kanban uses the same shared editor, validation, authorization, and update endpoint as table cells:

```php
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
->avatar(
    ImageColumn::make('assignee_id', 'Assignee')
        ->image(fn (Task $task) => $task->assignee?->avatar_url)
        ->circle()
        ->editable()
        ->editor('select')
        ->editOptions(User::query()->pluck('name', 'id')->all())
        ->editRules(['required', 'exists:users,id'])
)
```

Each method accepts a string attribute, closure, column, or `null`. Pass a column when inline editing is required.

For editor types, select options, validation errors, update behavior, and table usage, see [Inline Editing](/core-concepts/inline-editing/).

---

## Drag-and-Drop & Transitions

Enable card movement between columns and intra-column card reordering:

```php
->draggable()    // Allows dragging cards across columns
->reorderable()  // Allows reordering cards within the same column
```

### Authorizing Card Moves

You can authorize transitions conditionally based on the model, source column, and destination:

```php
->authorizeMove(function (Employee $employee, mixed $from, mixed $to): bool {
    // Only administrators can move cards to the 'Finance' column
    if ($to === 'Finance') {
        return auth()->user()?->isAdmin() ?? false;
    }

    return true;
})
```

### Enforcing State Machine Transitions

Restrict which status transitions are allowable:

```php
->allowTransitions(function (Employee $employee, mixed $from, mixed $to): bool {
    // Cannot move directly from People to Finance
    if ($from === 'People' && $to === 'Finance') {
        return false;
    }

    return true;
})
```

---

## Frontend Customization & Slots

The `Table` / `ZonvoirTable` component exposes dedicated slots, render props, and Svelte snippets to customize any part of the Kanban board:

<div class="zv-lang-panel" data-zv-lang="vue">

```vue
<template>
  <Table :table="table">
    <!-- Custom card rendering -->
    <template #kanban-card="{ card }">
      <div class="custom-card p-4 rounded bg-white shadow">
        <h3>{{ card.title }}</h3>
        <p>{{ card.description }}</p>
      </div>
    </template>

    <!-- Custom column header -->
    <template #kanban-header="{ column }">
      <div class="flex items-center justify-between">
        <span class="font-bold">{{ column.label }}</span>
        <span class="badge">{{ column.metric }}</span>
      </div>
    </template>

    <!-- Custom empty state -->
    <template #kanban-empty>
      <p class="text-xs text-slate-400">No cards in this column.</p>
    </template>
  </Table>
</template>
```

</div>

<div class="zv-lang-panel" data-zv-lang="react">

```tsx
<Table
  table={table}
  renderKanbanCard={({ card }) => (
    <div className="custom-card p-4 rounded bg-white shadow">
      <h3>{card.title}</h3>
      <p>{card.description}</p>
    </div>
  )}
  renderKanbanHeader={({ column }) => (
    <div className="flex items-center justify-between">
      <span className="font-bold">{column.label}</span>
      <span className="badge">{column.metric}</span>
    </div>
  )}
  renderKanbanEmpty={() => (
    <p className="text-xs text-slate-400">No cards in this column.</p>
  )}
/>
```

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

```svelte
<Table table={table}>
  {#snippet renderKanbanCard({ card })}
    <div class="custom-card p-4 rounded bg-white shadow">
      <h3>{card.title}</h3>
      <p>{card.description}</p>
    </div>
  {/snippet}

  {#snippet renderKanbanHeader({ column })}
    <div class="flex items-center justify-between">
      <span class="font-bold">{column.label}</span>
      <span class="badge">{column.metric}</span>
    </div>
  {/snippet}

  {#snippet renderKanbanEmpty()}
    <p class="text-xs text-slate-400">No cards in this column.</p>
  {/snippet}
</Table>
```

</div>

### Available Kanban Slots

| Slot Name | React / Svelte Prop | Props | Description |
| --- | --- | --- | --- |
| `kanban` | `renderKanban` | `kanban`, `table`, `tableApi` | Replaces the entire Kanban board component. |
| `kanban-column` | `renderKanbanColumn` | `column`, `cards` | Replaces an individual column. |
| `kanban-header` | `renderKanbanHeader` | `column` | Customizes column header. |
| `kanban-card` | `renderKanbanCard` | `card`, `column`, `draggable`, `onDragstart` | Customizes individual card layout. |
| `kanban-empty` | `renderKanbanEmpty` | `column` | Customizes column empty state. |
| `kanban-footer` | `renderKanbanFooter` | `column` | Customizes column footer or pagination. |
| `view-switcher` | `renderViewSwitcher` | `activeView`, `availableViews`, `setView` | Customizes the Table / Kanban view toggle buttons. |
