---
title: Kanban API Reference
description: Complete PHP and frontend API reference for Zonvoir Table Kanban board, including Kanban builder, KanbanColumn, HasKanban trait, and adapter components.
---

:::tip[Introduced in Zonvoir Table Pro 1.1.0]
See the [Pro installation and upgrade guide](/getting-started/installation/#upgrade-for-kanban-and-inline-editing) for the matching core and Vue adapter versions.
:::

`Zonvoir\InertiaTablePro\Kanban\Kanban` is the core builder class for configuring Kanban boards, swimlane columns, card attributes, and mutation policies in Zonvoir Table.

---

## PHP Traits: HasKanban & HasProFeatures

| Trait | Best For | What it Includes |
| --- | --- | --- |
| `Zonvoir\InertiaTablePro\Concerns\HasKanban` | Tables needing **only Kanban** | Standalone Kanban builder, view mode switching, card mutation endpoints |
| `Zonvoir\InertiaTablePro\Concerns\HasProFeatures` | Tables needing **all Pro features** | Includes `HasKanban` + `HasFilters` + `HasColumnPersistence` |

---

## Class Summary

| Item | Value |
| --- | --- |
| Class | `Zonvoir\InertiaTablePro\Kanban\Kanban` |
| Column Class | `Zonvoir\InertiaTablePro\Kanban\KanbanColumn` |
| Enum | `Zonvoir\InertiaTablePro\Enums\TableView` (`Table`, `Kanban`, `Both`) |
| Factory Methods | `Kanban::make()`, `KanbanColumn::make()` |

---

## Kanban Builder Methods

<div class="api-methods">
  <details class="api-method" name="api-methods">
    <summary><code>make()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public static function make(): static</code></pre>
      <p>Instantiate a new Kanban builder configuration.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>groupBy()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function groupBy(string $attribute): static</code></pre>
      <p>Set the Eloquent model attribute used to group cards into swimlane columns (e.g. <code>'status'</code>, <code>'department'</code>).</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>columns()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function columns(array $columns): static</code></pre>
      <p>Define the swimlane columns using an array of <code>KanbanColumn</code> instances.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>title()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function title(string|callable $value): static</code></pre>
      <p>Set the card title resolver, either as a model attribute string or a closure receiving the model.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>description()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function description(string|callable|null $value): static</code></pre>
      <p>Set the card description resolver, either as a model attribute string (including dot-notation relations) or a closure.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>cardColumns()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function cardColumns(array $columns): static</code></pre>
      <p>Define card fields using table column instances (<code>BadgeColumn</code>, <code>NumericColumn</code>, <code>BooleanColumn</code>, <code>ImageColumn</code>, <code>TextColumn</code>). These are rendered on cards using the exact column components.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>draggable()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function draggable(bool $enabled = true): static</code></pre>
      <p>Enable or disable drag-and-drop card movement across columns.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>reorderable()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function reorderable(bool $enabled = true): static</code></pre>
      <p>Enable or disable card reordering within columns. Requires <code>orderBy()</code> to be configured.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>perPage()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function perPage(int $perPage): static</code></pre>
      <p>Set the number of cards loaded per column page (between 1 and 200, default 25).</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>paginationMode()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function paginationMode(string $mode): static</code></pre>
      <p>Choose how each lane requests its next page. Supported values are <code>'infinite'</code> (the default) and <code>'load-more'</code>. Invalid values should be rejected by the Pro backend.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>columnMetric()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function columnMetric(string $attribute, string $aggregate = 'sum'): static</code></pre>
      <p>Replace the default per-lane card count with a backend aggregate. Supported aggregates are <code>sum</code>, <code>average</code>, <code>min</code>, and <code>max</code>. The resulting value is exposed to the frontend adapter as <code>column.metric</code>.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>authorizeMove()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function authorizeMove(callable $callback): static</code></pre>
      <p>Provide an authorization callback: <code>fn ($model, $from, $to): bool</code>.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>allowTransitions()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function allowTransitions(callable $callback): static</code></pre>
      <p>Provide a state-transition validation callback: <code>fn ($model, $from, $to): bool</code>.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>moveUsing()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function moveUsing(callable $callback): static</code></pre>
      <p>Customize the model persistence logic when a card is moved: <code>fn ($model, $destination, $kanban): void</code>.</p>
    </div>
  </details>
</div>

---

## KanbanColumn Methods

<div class="api-methods">
  <details class="api-method" name="api-methods">
    <summary><code>make()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public static function make(string $key, ?string $label = null, mixed $value = null): static</code></pre>
      <p>Create a new swimlane column definition. If <code>$value</code> is omitted, it defaults to <code>$key</code>.</p>
    </div>
  </details>

  <details class="api-method" name="api-methods">
    <summary><code>meta()</code></summary>
    <div class="api-method-body">
      <p><strong>Signature</strong></p>
      <pre><code>public function meta(array $meta): static</code></pre>
      <p>Attach arbitrary metadata badges to the column header.</p>
    </div>
  </details>
</div>

---

## Frontend Components & Props

Exported by `@zonvoir/inertia-table-vue`, `@zonvoir/inertia-table-react`, and `@zonvoir/inertia-table-svelte` (`KanbanBoard`, `KanbanCard`, `KanbanColumn`, `KanbanViewSwitcher`, `KanbanCardList`, `KanbanEmptyState`, and `useKanban`).

### `KanbanBoard`

The top-level container for all swimlane columns and card drag-and-drop operations.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `kanban` | `KanbanPayload` | **Required** | The normalized Kanban configuration and columns data. |
| `table` | `TableDefinition` | `undefined` | The parent table definition containing column types and actions. |
| `autoVisit` | `boolean` | `true` | Whether card movements trigger automated Inertia state reload. |

### `KanbanCard`

Individual card component with rich column rendering and unified actions.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `card` | `KanbanCardPayload` | **Required** | Card payload containing title, description, and metadata. |
| `column` | `KanbanColumnPayload` | **Required** | The current swimlane column this card belongs to. |
| `allColumns` | `KanbanColumnPayload[]` | `[]` | All available columns for keyboard/mobile move destinations. |
| `table` | `TableDefinition` | `undefined` | Parent table definition for column resolution and row actions. |
| `draggable` | `boolean` | `false` | Whether the card is draggable. |
