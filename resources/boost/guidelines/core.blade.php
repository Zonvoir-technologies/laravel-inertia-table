# Zonvoir Table

Zonvoir Table provides Laravel table definitions and first-party Inertia adapters for Vue (`@zonvoir/inertia-table-vue`), React (`@zonvoir/inertia-table-react`), and Svelte (`@zonvoir/inertia-table-svelte`).

- Keep querying, sorting, searching, pagination, row metadata, actions, and exports in PHP table classes.
- Keep rendering, interaction, and visual customization in the application's frontend adapter. Do not serialize PHP callbacks as frontend renderers.
- Generate tables with `php artisan make:zon-table NameTable --model=Model`, or create a class extending `Zonvoir\InertiaTable\Table`.
- Pass a table instance to Inertia, then render it with `<ZonvoirTable :table="tableProp" />` in Vue or `<ZonvoirTable table={tableProp} />` in React and Svelte.
- Give each table a unique name with `->named()` when a page contains multiple tables so their query-string state remains isolated.
- Use only APIs present in the installed package version. Treat filters, inline editing, column reordering, and Kanban as optional Pro features unless the Pro package is installed.
- Use the `zonvoir-table-development` skill for implementation details and package-specific testing guidance.
