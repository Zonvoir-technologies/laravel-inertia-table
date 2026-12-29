# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Zonvoir Table Pro 1.1.0

### Added

- [Kanban Board](https://zonvoir-table.com/core-concepts/kanban/) lets Pro users switch between table and board views and move cards between workflow lanes.
- [Inline Editing](https://zonvoir-table.com/core-concepts/inline-editing/) lets Pro users edit supported table cells and Kanban card fields in place with server-side authorization and validation.

See the [Pro installation and upgrade guide](https://zonvoir-table.com/getting-started/installation/#upgrade-for-kanban-and-inline-editing) for the matching core and Vue adapter versions.

## [1.3.0] - 2026-12-29

### Added
- **Docs**: `/llms-full.txt`, the full text of every documentation page as Markdown in one file, regenerated from the doc pages on every docs build.
- **Docs**: SEO validator checks for `llms.txt` (broken links, unlisted pages, version matches `vue/package.json`, pricing matches the homepage plans) and `llms-full.txt` (every page included, no unconverted HTML or lost inline code).

### Changed
- **Docs**: Rewrote `llms.txt` with Core vs Pro editions, a quick start, the `ZonvoirTable` component name, `DateTimeFilter`, and notes for AI assistants.
- **Release**: The release procedure now includes updating the version in `docs/public/llms.txt`.

### Fixed
- **Docs**: The example issue template on the Troubleshooting page no longer breaks out of its code block.

## [1.2.1] - 2026-12-17

### Added
- **Kanban boards (Pro)**: Table and Kanban views with URL-backed view switching, drag-and-drop card movement with keyboard controls, permission checks and rollback on failed moves, and independently paginated lanes with infinite scroll or load more.
- **Inline editing (Pro)**: Shared editors for table cells and Kanban cards (text, textarea, number, boolean, searchable select, date, date and time, image URL) with server-side validation and per-record authorization.
- **Columns**: Laravel macro support so extensions can register additional column methods.
- **Theme**: System dark mode support.
- **Docs**: Guides and API references for Kanban and inline editing, private Composer installation for Pro, and Laravel Boost guidance.

### Fixed
- Dark styles no longer leak into light mode.
- Improved keyboard focus in the view switcher.

### Security
- Navigation URLs are restricted to relative paths or HTTP(S), and mutation requests stay same-origin.

## [1.1.1] - 2026-11-23

### Fixed
- **Docs**: Checkout URLs on the homepage now point to the production domain.

## [1.1.0] - 2026-11-20

### Added
- **Custom action handlers**: Row actions can be handled in the frontend.
- **Pro filters UI**: Filter button, panel, drawer and header layouts, active filter chips, and typed filter editors (text, numeric, set, date, boolean).
- **Column persistence (Pro)**: `useColumnPersistence` composable for drag-and-drop column ordering.
- **UI components**: Common select, date picker, date range picker, and confirm dialog components.
- **Docs**: Interactive code tabs, SEO improvements, and a clearer open-source scope.

### Fixed
- Row selection resets when the search query changes.
- The header no longer collapses when no rows are selectable.

## [1.0.2] - 2026-09-18

### Fixed
- Table URLs honor `preserveScroll` and `preserveState`.

### Changed
- **Docs**: Rewrote the Vue adapter README with Composer setup, documentation links, and basic usage.

## [1.0.1] - 2026-09-14

### Added
- **Generator paths**: `make:zon-table` accepts a `--path` option or a path in its argument, reads PSR-4 namespaces from `composer.json`, and respects a new `tables_path` config key.
- **Pagination config**: `$defaultPerPage` and `$perPageOptions` fall back to `config('zonvoir-table.pagination')`. A default page size missing from the options is added automatically.
- **Docs**: Troubleshooting guide and configuration reference.

### Changed
- npm publishing uses GitHub Actions OIDC Trusted Publishing.

## [1.0.0] - 2026-09-13

### Added
- Automated release workflows, version verification scripts, and release documentation.

### Fixed
- CI runs on PHP 8.3 by pinning the Composer platform version.

## [0.1.0] - 2026-03-13

### Added
- **Canonical Release Identity**: Published under `zonvoir/laravel-inertia-table` (Composer) and `@zonvoir/inertia-table-vue` (npm) with root PHP namespace `Zonvoir\InertiaTable`.
- **Apache 2.0 Licensing**: Transitioned entire repository to the Apache License 2.0 across PHP package, Vue adapter, and documentation.
- **Fluent Table Builder (Laravel)**:
  - Base `Table` class with declarative column, action, and filter definitions.
  - Multi-driver pagination support: LengthAware, Simple, and Cursor pagination.
  - Robust multi-column sorting and global/column-specific search.
  - Bulk actions and single-row actions with authorization and confirmation modals.
  - Data export pipeline with configurable formats and queueable jobs.
  - Artisan generator command: `php artisan make:zon-table`.
- **Vue 3 Adapter (`@zonvoir/inertia-table-vue`)**:
  - Headless composables: `useTable` (state, pagination, sorting, search, column visibility, sticky columns) and `useActions` (row selection, action execution).
  - Out-of-the-box UI component (`ZonvoirTable` / `Table`) with comprehensive slots and full Tailwind CSS v3.4 and v4 theme integration.
  - Configuration API via `configureTable` and `:config` component prop.
- **Documentation & Deployment**:
  - Astro & Starlight documentation site published at `zonvoir-table.com`.
  - Optimized hero media assets with modern WebP delivery.
  - Automated zero-downtime static documentation deployment workflow in CI with release artifact verification.
  - Full GitHub Actions CI pipeline covering PHP (8.3, 8.4), Vue quality gates, and release readiness assertions.
