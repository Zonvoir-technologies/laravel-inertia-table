---
title: AI-Assisted Coding with Laravel Boost
description: Give AI coding agents accurate Zonvoir Table guidance using the Laravel Boost skill and guidelines shipped with the package.
---

Zonvoir Table ships with native [Laravel Boost](https://laravel.com/docs/boost) resources so supported AI coding agents can understand the package's architecture, APIs, and development conventions.

The integration helps an agent keep backend querying and table metadata in PHP, choose APIs available in the installed package version, and distinguish core features from optional Pro features. The bundled frontend examples use Vue. For React and Svelte rendering and customization, use the framework selector in the [Basic Usage](/core-concepts/basic-usage/) and [Slots](/advanced/slots/) guides.

## Install Laravel Boost

Install Boost as a development dependency in the Laravel application that uses Zonvoir Table:

```bash
composer require laravel/boost --dev
```

Run the interactive installer and select the agents and features you use:

```bash
php artisan boost:install
```

Boost detects `zonvoir/laravel-inertia-table` in the application's Composer dependencies and installs the resources shipped by the package. You do not need to copy the Zonvoir skill into your application manually.

:::note
Laravel Boost is development tooling. It is not required to render tables and does not need to be installed as a production dependency.
:::

## Included AI Resources

Zonvoir Table provides two complementary resources.

### Core guidelines

The core guidelines give the agent a small set of rules that apply throughout a coding session:

- Laravel owns querying, state, actions, exports, and serialized table metadata.
- The Vue adapter owns rendering, interaction, slots, and visual customization in Vue applications.
- Multiple tables on one page should have unique names so their query-string state remains isolated.
- Filters, inline editing, column reordering, and Kanban should be treated as Pro features unless the Pro package is installed.

Guidelines are loaded as general project context. They are intentionally concise.

### Zonvoir Table development skill

The `zonvoir-table-development` skill is loaded on demand when a task involves Zonvoir Table. It guides the agent through:

- Generating and defining table classes
- Choosing and configuring typed columns
- Searching, sorting, and pagination
- Row actions, bulk actions, and exports
- Normalized payload conventions
- Vue rendering, scoped slots, styling, and custom actions
- Backend and frontend verification

The skill gives the agent package-specific direction without placing the complete API reference into every conversation. The installed package and this documentation remain the source of truth for individual methods and options.

## Example Prompts

After Boost is configured, you can ask your coding agent to work in terms of the desired table behavior:

```text
Create a UsersTable with searchable name and email columns, sortable registration date, and cursor pagination.
```

```text
Add an authorized archive row action with a confirmation dialog to OrdersTable and cover it with a Pest test.
```

```text
Customize the status cell with a custom cell slot while preserving the built-in row navigation and selection behavior.
```

Include relevant application constraints in the prompt, especially authorization rules, expected query behavior, and whether Zonvoir Table Pro is installed.

## Keep the Resources Updated

After updating Zonvoir Table or Laravel Boost, refresh generated agent resources:

```bash
php artisan boost:update
```

Re-run `boost:install` if you want to change the selected coding agents or enabled Boost features. Generated agent configuration can differ between tools, so follow the [Laravel Boost documentation](https://laravel.com/docs/boost) for editor-specific connection steps.

## Without Laravel Boost

Zonvoir Table works normally without Laravel Boost. The Boost integration only improves the context available to AI coding agents; it does not change the package's runtime behavior.

Continue to [Basic Usage](/core-concepts/basic-usage/) to build a table, or see [Generating Tables](/core-concepts/generate-tables/) for the Artisan scaffolding workflow.
