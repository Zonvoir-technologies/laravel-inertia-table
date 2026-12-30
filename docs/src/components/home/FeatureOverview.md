<section class="zv-ledger hm-page-tb" aria-label="Capability ledger">
<div class="shape-wrp-cl">
 <div class="shape-ring shape-ring-1"></div>
        <div class="shape-ring shape-ring-2"></div>
        <div class="bg-shape shape-1"></div>
        <div class="bg-shape shape-2"></div>
        <div class="bg-pattern pattern-left"></div>
        <div class="bg-pattern pattern-right"></div>
</div>
<div class="zv-ledger-head">
<p class="zv-eyebrow the-capability-ledger">The capability ledger</p>
<h2>Every row, <span>accounted for.</span></h2>
<p class="zn-tb-sb">Zonvoir Table's own feature set, kept in the same format your users will see it in.</p>
</div>
<div class="zv-ledger-grid" role="table" aria-label="Zonvoir Table capabilities">
<div class="zv-ledger-row zv-ledger-header" role="row"><span>No.</span><span>Capability</span><span>Layer</span><span>Status</span></div>
<div class="zv-ledger-row core" role="row"><span>01</span><span>Table Definition</span><span>PHP</span><span><em>Core</em></span></div>
<div class="zv-ledger-row core" role="row"><span>02</span><span>Typed Columns</span><span>PHP</span><span><em>Core</em></span></div>
<div class="zv-ledger-row live" role="row"><span>03</span><span>Search &amp; Sort</span><span>Query</span><span><em>Live</em></span></div>
<div class="zv-ledger-row filtered" role="row"><span>04</span><span>Advanced Table Filters</span><span>Query</span><span><em>Pro</em></span></div>
<div class="zv-ledger-row cursor" role="row"><span>05</span><span>Pagination</span><span>Query</span><span><em>Standard / Cursor</em></span></div>
<div class="zv-ledger-row interactive" role="row"><span>06</span><span>Row &amp; Bulk Actions</span><span>Frontend</span><span><em>Interactive</em></span></div>
<div class="zv-ledger-row interactive" role="row"><span>07</span><span>Column Visibility &amp; Sticky</span><span>Frontend</span><span><em>Interactive</em></span></div>
<div class="zv-ledger-row interactive" role="row"><span>08</span><span>Column Reordering</span><span>Frontend</span><span><em>Pro</em></span></div>
<div class="zv-ledger-row filtered" role="row"><span>09</span><span>Excel, CSV &amp; PDF Exports</span><span>Server</span><span><em>Filtered / Selected</em></span></div>
<div class="zv-ledger-row generated" role="row"><span>10</span><span>TypeScript Types</span><span>Frontend</span><span><em>Generated</em></span></div>
<div class="zv-ledger-row filtered" role="row"><span>11</span><span>Kanban Board</span><span>Full-stack</span><span><em>Pro</em></span></div>
<div class="zv-ledger-row filtered" role="row"><span>12</span><span>Inline Editing</span><span>Full-stack</span><span><em>Pro</em></span></div>
</div>

</section>

<section class="zv-code zv-code-wrapper" aria-label="Table definition and frontend adapter examples">
<div class="zv-code-copy">
<p class="zv-eyebrow">Backend Definition + First-Party Adapters</p>
<h2>Define once. <span>Render in Vue, React, or Svelte.</span></h2>
<p class="cd-desc">A single PHP class defines the Eloquent query, columns, URL state, row actions, and exports. First-party Vue 3, React 18/19, and Svelte 5 adapters render the normalized payload with zero boilerplate.</p>
</div>

<div class="zv-terminal-shell">
<input class="hero-tab-radio" type="radio" name="hero-code-tab" id="hero-code-php" checked>
<input class="hero-tab-radio" type="radio" name="hero-code-tab" id="hero-code-vue">
<input class="hero-tab-radio" type="radio" name="hero-code-tab" id="hero-code-react">
<input class="hero-tab-radio" type="radio" name="hero-code-tab" id="hero-code-svelte">

<div class="terminal-window" aria-label="UsersTable PHP, Vue, React, and Svelte examples">
<div class="terminal-bar">
<div class="terminal-dots"><span></span><span></span><span></span></div>
<div class="terminal-tabs"><label for="hero-code-php" class="hero-tab-btn tab-btn-php"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg><span class="tab-label">UsersTable.php</span></label><label for="hero-code-vue" class="hero-tab-btn tab-btn-vue"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M2 3h3.5L12 14 18.5 3H22L12 21 2 3z" fill="#41B883"/><path d="M6.5 3h3.5L12 7 14 3h3.5L12 11.5 6.5 3z" fill="#35495E"/></svg><span class="tab-label">UsersIndex.vue</span></label><label for="hero-code-react" class="hero-tab-btn tab-btn-react"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="2.1" fill="#087EA4"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#087EA4" stroke-width="1.5"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#087EA4" stroke-width="1.5" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#087EA4" stroke-width="1.5" transform="rotate(120 12 12)"/></svg><span class="tab-label">UsersIndex.tsx</span></label><label for="hero-code-svelte" class="hero-tab-btn tab-btn-svelte"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path fill="#FF3E00" d="M18.6 5.4A5.1 5.1 0 0 0 11.4 4L7.1 6.7a4.6 4.6 0 0 0-2 4.7 4.7 4.7 0 0 0 .7 1.9 4.7 4.7 0 0 0-.7 3.5 5 5 0 0 0 7.1 3.7l4.3-2.7a4.6 4.6 0 0 0 2-4.7 4.7 4.7 0 0 0-.7-1.9 4.7 4.7 0 0 0 .8-5.8Z"/></svg><span class="tab-label">UsersIndex.svelte</span></label></div>
</div>

<div class="hero-code-pane pane-php">
<pre><code><span class="ln">1</span>  <b>use</b> App\Models\User;
<span class="ln">2</span>  <b>use</b> Zonvoir\InertiaTable\Columns\TextColumn;
<span class="ln">3</span>  <b>use</b> Zonvoir\InertiaTable\Table;
<span class="ln">4</span>
<span class="ln">5</span>  <b>final class</b> UsersTable <b>extends</b> Table
<span class="ln">6</span>  {
<span class="ln">7</span>     <b>protected</b> ?string $resource = User::class;
<span class="ln">8</span>     <b>protected</b> ?string $defaultSort = 'name';
<span class="ln">9</span>
<span class="ln">10</span>     <b>public function</b> columns(): array
<span class="ln">11</span>     {
<span class="ln">12</span>         <b>return</b> [
<span class="ln">13</span>             TextColumn::make('name')->searchable()->sortable(),
<span class="ln">14</span>             TextColumn::make('email')->searchable(),
<span class="ln">15</span>         ];
<span class="ln">16</span>     }
<span class="ln">17</span>  }</code></pre>
</div>

<div class="hero-code-pane pane-vue">
<pre><code><span class="ln">1</span>  &lt;<b>script</b> setup lang="ts"&gt;
<span class="ln">2</span>  <b>import</b> { ZonvoirTable, <b>type</b> TableResource } <b>from</b> '@zonvoir/inertia-table-vue';
<span class="ln">3</span>
<span class="ln">4</span>  defineProps&lt;{ users: TableResource }&gt;();
<span class="ln">5</span>  &lt;/<b>script</b>&gt;
<span class="ln">6</span>
<span class="ln">7</span>  &lt;<b>template</b>&gt;
<span class="ln">8</span>    &lt;<b>ZonvoirTable</b> :table="users" /&gt;
<span class="ln">9</span>  &lt;/<b>template</b>&gt;</code></pre>
</div>

<div class="hero-code-pane pane-react">
<pre><code><span class="ln">1</span>  <b>import</b> { ZonvoirTable, <b>type</b> TableResource } <b>from</b> '@zonvoir/inertia-table-react';
<span class="ln">2</span>
<span class="ln">3</span>  <b>export default function</b> UsersIndex({ users }: { users: TableResource }) {
<span class="ln">4</span>      <b>return</b> &lt;<b>ZonvoirTable</b> table={users} /&gt;;
<span class="ln">5</span>  }</code></pre>
</div>

<div class="hero-code-pane pane-svelte">
<pre><code><span class="ln">1</span>  &lt;<b>script</b> lang="ts"&gt;
<span class="ln">2</span>  <b>import</b> { ZonvoirTable, <b>type</b> TableResource } <b>from</b> '@zonvoir/inertia-table-svelte';
<span class="ln">3</span>
<span class="ln">4</span>  <b>let</b> { users }: { users: TableResource } = $props();
<span class="ln">5</span>  &lt;/<b>script</b>&gt;
<span class="ln">6</span>
<span class="ln">7</span>  &lt;<b>ZonvoirTable</b> table={users} /&gt;</code></pre>
</div>

</div>

<div class="floating-tags">
<div class="tag tag-red">
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></svg> Query
</div>
<div class="tag tag-purple">
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg> Columns
</div>
<div class="tag tag-green">
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg> URL State
</div>
<div class="tag tag-orange">
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg> Export
</div>
</div>
</div>

</section>

<div class="shpcl-wr">
<div class="zv-ledger-head" bis_skin_checked="1">
<p class="zv-eyebrow the-capability-ledger">Features</p>
<h2>Built for every row.<span> Ready for</span> every workflow.
</h2>

</div>
<div class="shape-wrp-cl">
 <div class="shape-ring shape-ring-1"></div>
        <div class="shape-ring shape-ring-2"></div>
        <div class="bg-shape shape-1"></div>
        <div class="bg-shape shape-2"></div>
        <div class="bg-pattern pattern-left"></div>
        <div class="bg-pattern pattern-right"></div>
</div>

<section id="demo" class="feature-console wrap-console" aria-label="Feature overview">

<input class="feature-tab-input" type="radio" name="home-feature" id="feature-table" checked>
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-search">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-sorting">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-filters">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-pagination">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-actions">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-bulk">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-columns">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-reorder">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-sticky">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-exports">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-url">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-multiple">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-kanban">
<input class="feature-tab-input" type="radio" name="home-feature" id="feature-inline-editing">
<aside class="feature-rail">
<!-- <div class="rail-path">~/features</div> -->
<p>Core</p>
<label for="feature-table">Table Definition</label>
<label for="feature-search">Search State</label>
<label for="feature-sorting">Sorting</label>
<label for="feature-pagination">Pagination</label>
<label for="feature-actions">Row Actions & Links</label>
<label for="feature-bulk">Bulk Actions</label>
<p>Presentation</p>
<label for="feature-columns">Columns</label>
<label for="feature-sticky">Sticky Columns</label>
<p>Data</p>
<label for="feature-exports">Excel, CSV &amp; PDF</label>
<label for="feature-url">URL State</label>
<label for="feature-multiple">Multiple Tables</label>
<p>Pro</p>
<label for="feature-filters">Filters</label>
<label for="feature-reorder">Column Reordering</label>
<label for="feature-kanban">Kanban Board</label>
<label for="feature-inline-editing">Inline Editing</label>
</aside>
<div class="feature-main">
<div class="feature-panel panel-table"><p class="feature-breadcrumb">features <span>/</span> table-definition.php</p><h2><span>#</span> Built-in Table Definition</h2><p>One PHP class drives the query, columns, URL state, row actions, exports, and frontend metadata.</p><div class="feature-content"><ul><li>Resolve an Eloquent model class or query builder.</li><li>Return typed column, action, and export definitions.</li><li>Serialize a stable payload for Inertia.</li></ul><div class="terminal-window" aria-label="Table definition PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>table-definition.php</strong></div><pre><code><span class="ln">1</span>  UsersTable::make();</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/generate-tables/">Read the Table Generation Guide →</a></p></div></div>
<div class="feature-panel panel-search"><p class="feature-breadcrumb">features <span>/</span> search-state.php</p><h2><span>#</span> Search State</h2><p>Search can be table-level, column-level, or customized with callbacks in the query builder layer.</p><div class="feature-content"><ul><li>Set searchable fields on the table.</li><li>Mark individual columns as searchable.</li><li>Keep search state in the query string.</li></ul><div class="terminal-window" aria-label="Search state PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>search-state.php</strong></div><pre><code><span class="ln">1</span>  <b>protected</b> array|string|null $search = ['name', 'email'];
<span class="ln">2</span>
<span class="ln">3</span>  TextColumn::make('name')->searchable();</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/searching/">Read the Searching Guide →</a></p></div></div>
<div class="feature-panel panel-sorting"><p class="feature-breadcrumb">features <span>/</span> sorting.php</p><h2><span>#</span> Sorting</h2><p>Sortable columns expose direction-aware query state while the backend stays in charge of the query.</p><div class="feature-content"><ul><li>Enable sorting per column.</li><li>Use `-column` for descending defaults.</li><li>Override sorting with `sortUsing()` when needed.</li></ul><div class="terminal-window" aria-label="Sorting PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>sorting.php</strong></div><pre><code><span class="ln">1</span>  <b>protected</b> ?string $defaultSort = '-created_at';
<span class="ln">2</span>
<span class="ln">3</span>  TextColumn::make('name')->sortable();</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/sorting/">Read the Sorting Guide →</a></p></div></div>
<div class="feature-panel panel-filters"><p class="feature-breadcrumb">pro <span>/</span> filters.php</p><h2><span>#</span> Advanced Table Filters · Pro</h2><p>Strongly-typed filter builders support text, numeric, set, boolean, date, and date-time clauses in drawer or header layouts.</p><div class="feature-content"><ul><li>Add `HasFilters` or `HasProFeatures` to your table class.</li><li>Define `TextFilter`, `SetFilter`, `DateFilter`, or custom clauses in `filters()`.</li><li>Persist active filter clauses seamlessly in URL query state.</li></ul><div class="terminal-window" aria-label="Pro filters PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>filters.php</strong></div><pre><code><span class="ln">1</span>  <b>use</b> Zonvoir\InertiaTablePro\Filters\TextFilter;
<span class="ln">2</span>  <b>use</b> Zonvoir\InertiaTablePro\Filters\SetFilter;
<span class="ln">3</span>
<span class="ln">4</span>  <b>public function</b> filters(): array
<span class="ln">5</span>  {
<span class="ln">6</span>      <b>return</b> [
<span class="ln">7</span>          TextFilter::make('name'),
<span class="ln">8</span>          SetFilter::make('status')->options(['active' =&gt; 'Active', 'archived' =&gt; 'Archived']),
<span class="ln">9</span>      ];
<span class="ln">10</span> }</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/filters/">Read the Filters Guide →</a></p></div></div>
<div class="feature-panel panel-pagination"><p class="feature-breadcrumb">features <span>/</span> pagination.php</p><h2><span>#</span> Pagination</h2><p>Pagination configuration lives with the table, including allowed page sizes and pagination strategy.</p><div class="feature-content"><ul><li>Standard, simple, and cursor modes.</li><li>Configurable per-page options.</li><li>Normalized page, cursor, and per-page input.</li></ul><div class="terminal-window" aria-label="Pagination PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>pagination.php</strong></div><pre><code><span class="ln">1</span>  <b>protected</b> ?int $defaultPerPage = 30;
<span class="ln">2</span>  <b>protected</b> ?array $perPageOptions = [15, 30, 50];</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/pagination/">Read the Pagination Guide →</a></p></div></div>
<div class="feature-panel panel-actions"><p class="feature-breadcrumb">features <span>/</span> row-actions.php</p><h2><span>#</span> Row Actions & Links</h2><p>Actions and row URLs are serialized as metadata so your frontend adapter can render the right controls.</p><div class="feature-content"><ul><li>Return actions from `actions()`.</li><li>Use `Url` for route and Inertia metadata.</li><li>Support authorization, disabled, hidden, and confirm states.</li></ul><div class="terminal-window" aria-label="Row actions PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>row-actions.php</strong></div><pre><code><span class="ln">1</span>  Action::make('Edit')
<span class="ln">2</span>      ->url(<b>fn</b> ($user, $url) =&gt; $url->route('users.edit', $user));</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/row-actions/">Read the Row Actions Guide →</a></p></div></div>
<div class="feature-panel panel-bulk"><p class="feature-breadcrumb">features <span>/</span> bulk-actions.php</p><h2><span>#</span> Bulk Actions</h2><p>Bulk actions reuse the action API and execute against selected row keys.</p><div class="feature-content"><ul><li>Enable bulk mode with `asBulkAction()`.</li><li>Use `onlyAsBulkAction()` for bulk-only flows.</li><li>Control chunk size and strategy.</li></ul><div class="terminal-window" aria-label="Bulk actions PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>bulk-actions.php</strong></div><pre><code><span class="ln">1</span>  Action::make('Archive')
<span class="ln">2</span>      ->asBulkAction(chunkSize: 100)
<span class="ln">3</span>      ->confirm('Archive users?');</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/bulk-actions/">Read the Bulk Actions Guide →</a></p></div></div>
<div class="feature-panel panel-columns"><p class="feature-breadcrumb">features <span>/</span> columns.php</p><h2><span>#</span> Columns</h2><p>One Columns guide covers common options plus text, numeric, boolean, badge, image, date, date-time, and action columns.</p><div class="feature-content"><ul><li>Shared visibility, sizing, sticky, search, and sort metadata.</li><li>Column-specific display settings.</li><li>Export labels, values, formats, and styles.</li></ul><div class="terminal-window" aria-label="Columns PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>columns.php</strong></div><pre><code><span class="ln">1</span>  BadgeColumn::make('status')
<span class="ln">2</span>      ->colors(['active' =&gt; 'success'])
<span class="ln">3</span>      ->solid();</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/columns/">Read the Typed Columns Guide →</a></p></div></div>
<div class="feature-panel panel-reorder"><p class="feature-breadcrumb">pro <span>/</span> column-reorder.php</p><h2><span>#</span> Column Reordering · Pro</h2><p>Interactive drag-and-drop column reordering with per-user database persistence across sessions.</p><div class="feature-content"><ul><li>Rearrange columns via header drag-and-drop or visibility menu handles.</li><li>Automatically persist customized column order per authenticated user.</li><li>Clear the saved order and restore the PHP-defined order on the next table response.</li></ul><div class="terminal-window" aria-label="Pro column reordering PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>column-reorder.php</strong></div><pre><code><span class="ln">1</span>  <b>use</b> Zonvoir\InertiaTablePro\Concerns\HasColumnPersistence;
<span class="ln">2</span>
<span class="ln">3</span>  <b>final class</b> UsersTable <b>extends</b> Table
<span class="ln">4</span>  {
<span class="ln">5</span>      <b>use</b> HasColumnPersistence;
<span class="ln">6</span>  }</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/column-reorder/">Read the Column Reordering Guide →</a></p></div></div>
<div class="feature-panel panel-sticky"><p class="feature-breadcrumb">features <span>/</span> sticky-columns.php</p><h2><span>#</span> Sticky Columns</h2><p>Sticky columns keep high-value identifiers visible while users scan wide data sets.</p><div class="feature-content"><ul><li>Enable sticky behavior per column.</li><li>Pair with width metadata for predictable layout.</li><li>Allow sticky overrides through table state.</li></ul><div class="terminal-window" aria-label="Sticky columns PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>sticky-columns.php</strong></div><pre><code><span class="ln">1</span>  TextColumn::make('name')
<span class="ln">2</span>      ->sticky()
<span class="ln">3</span>      ->width('16rem');</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/sticky-columns/">Read the Sticky Columns Guide →</a></p></div></div>
<div class="feature-panel panel-exports"><p class="feature-breadcrumb">features <span>/</span> exports.php</p><h2><span>#</span> Excel, CSV &amp; PDF Exports</h2><p>Return export definitions from the table and choose filtered or selected-row export scope. PDF output requires a compatible renderer.</p><div class="feature-content"><ul><li>Export XLSX and CSV with the standard installation.</li><li>Add DOMPDF, mPDF, or TCPDF for PDF output.</li><li>Limit to filtered or selected rows and queue large exports.</li></ul><div class="terminal-window" aria-label="Excel exports PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>exports.php</strong></div><pre><code><span class="ln">1</span>  Export::make('Users', 'users.xlsx')
<span class="ln">2</span>      ->limitToFilteredRows();</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/exports/">Read the Exports Guide →</a></p></div></div>
<div class="feature-panel panel-url"><p class="feature-breadcrumb">features <span>/</span> url-state.php</p><h2><span>#</span> URL State</h2><p>Table state is represented in query string keys for page, per-page, cursor, search, sort, direction, columns, and sticky overrides.</p><div class="feature-content"><ul><li>Name tables to namespace query state.</li><li>Generate navigation URLs from the current state.</li><li>Keep reloads and browser history predictable.</li></ul><div class="terminal-window" aria-label="URL state PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>url-state.php</strong></div><pre><code><span class="ln">1</span>  $table->navigation()->search('olivia');
<span class="ln">2</span>  $table->navigation()->sort('name');</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/api/configuration/#tablestate">Read the Table State & URL API →</a></p></div></div>
<div class="feature-panel panel-multiple"><p class="feature-breadcrumb">features <span>/</span> multiple-tables.php</p><h2><span>#</span> Multiple Tables</h2><p>Name each table to avoid query string collisions when a page renders more than one table.</p><div class="feature-content"><ul><li>Use `named()` or `as()`.</li><li>Separate page, search, sort, columns, and sticky state.</li><li>Render multiple independent table payloads.</li></ul><div class="terminal-window" aria-label="Multiple tables PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>multiple-tables.php</strong></div><pre><code><span class="ln">1</span>  UsersTable::make()->named('users')->results();
<span class="ln">2</span>  OrdersTable::make()->named('orders')->results();</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/multiple-tables/">Read the Multiple Tables Guide →</a></p></div></div>
<div class="feature-panel panel-kanban"><p class="feature-breadcrumb">pro <span>/</span> kanban.php</p><h2><span>#</span> Kanban Board</h2><p>Turn the same Eloquent-backed table data into interactive workflow lanes with table and Kanban view switching.</p><div class="feature-content"><ul><li>Group cards into independently paginated columns.</li><li>Move and reorder cards with authorization and transition rules.</li><li>Reuse typed columns, row actions, and inline editors on cards.</li></ul><div class="terminal-window" aria-label="Pro Kanban PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>kanban.php</strong></div><pre><code><span class="ln">1</span>  <b>use</b> HasKanban;
<span class="ln">2</span>
<span class="ln">3</span>  <b>public function</b> kanban(): ?Kanban
<span class="ln">4</span>  {
<span class="ln">5</span>      <b>return</b> Kanban::make()->groupBy('status')->draggable();
<span class="ln">6</span>  }</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/kanban/">Read the Kanban Guide →</a></p></div></div>
<div class="feature-panel panel-inline-editing"><p class="feature-breadcrumb">pro <span>/</span> inline-editing.php</p><h2><span>#</span> Inline Editing</h2><p>Edit supported table cells and Kanban card fields in place while validation and authorization remain on the server.</p><div class="feature-content"><ul><li>Choose text, textarea, number, boolean, select, date, or image URL editors.</li><li>Validate every submitted value with Laravel rules.</li><li>Refresh through Inertia or handle successful JSON update events.</li></ul><div class="terminal-window" aria-label="Pro inline editing PHP example"><div class="terminal-bar"><span></span><span></span><span></span><strong>inline-editing.php</strong></div><pre><code><span class="ln">1</span>  TextColumn::make('name')
<span class="ln">2</span>      ->editable()
<span class="ln">3</span>      ->editRules(['required', 'max:255']);</code></pre></div><p class="read-mr" style="margin-top: 1rem;"><a href="/core-concepts/inline-editing/">Read the Inline Editing Guide →</a></p></div></div>
</div>
</section>
</div>
