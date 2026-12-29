---
title: Installation & Setup
description: Install the free or paid Zonvoir Table packages in Laravel, add the Vue 3 adapter, and configure Tailwind CSS.
---

Install the Laravel package and Vue adapter to start using Zonvoir Table in your application. If you are new to the package, review the [Introduction to Zonvoir Table](/getting-started/introduction/) and verify your environment meets the [system requirements](/getting-started/requirements/) (PHP 8.3+, Laravel 11/12/13, Vue 3.4+).

## Install the Laravel package

Install Zonvoir Table using Composer:

```bash
composer require zonvoir/laravel-inertia-table
```

The package auto-discovers its service provider in Laravel.

## Install the Vue adapter

Install the Vue adapter using your preferred JavaScript package manager:

```bash
npm install @zonvoir/inertia-table-vue
```

Or with pnpm:

```bash
pnpm add @zonvoir/inertia-table-vue
```

Or Yarn:

```bash
yarn add @zonvoir/inertia-table-vue
```

## Install Zonvoir Table Pro (paid)

Zonvoir Table Pro is an optional Composer package that adds advanced filters, persisted column reordering, Kanban boards, and inline editing. It uses the same `@zonvoir/inertia-table-vue` adapter installed above, so no separate Pro frontend package is required.

First, [purchase a Pro license](https://app.zonvoir-table.com) or sign in to the customer portal. Copy the private Composer repository username and license key shown for your license.

Configure Composer authentication globally so the credentials are not written to your project's `composer.json`:

```bash
composer config --global --auth http-basic.satis.zonvoir-table.com YOUR_REPOSITORY_USERNAME YOUR_LICENSE_KEY
```

Add the private repository to your project and install the Pro package:

```bash
composer config repositories.zonvoir-table composer https://satis.zonvoir-table.com
composer require zonvoir/laravel-inertia-table-pro
```

The package and service provider are discovered automatically. Run its migration to create the table used for per-user column preferences:

```bash
php artisan migrate
```

Publishing the Pro configuration is optional:

```bash
php artisan zon-table-pro:publish-config
```

:::caution[Keep your license key private]
Never commit Composer credentials, `auth.json`, license keys, or downloaded Pro package archives to source control. Configure credentials separately in CI and deployment environments.
:::

After installation, use `Zonvoir\InertiaTablePro\Concerns\HasProFeatures` for all Pro capabilities, or add only the feature trait you need, such as `HasFilters`, `HasKanban`, or `HasColumnPersistence`.

### Upgrade for Kanban and Inline Editing

[Kanban Board](/core-concepts/kanban/) and [Inline Editing](/core-concepts/inline-editing/) were introduced in **Zonvoir Table Pro 1.1.0**. To use these features in Vue, pair this Pro release with version **1.2.1** of the core package and Vue adapter.

If you already have Pro installed, update your package constraints and dependencies:

```bash
composer require "zonvoir/laravel-inertia-table:^1.2.1" "zonvoir/laravel-inertia-table-pro:^1.1.0"
npm install "@zonvoir/inertia-table-vue@^1.2.1"
```

## Import the component

Import `ZonvoirTable` wherever you need to render a table:

```vue
<script setup lang="ts">
import { ZonvoirTable } from '@zonvoir/inertia-table-vue';
</script>
```

You can then render a table payload returned by your Laravel application:

```vue
<template>
  <ZonvoirTable :table="users" />
</template>
```

## Configure Tailwind CSS

If your application uses Tailwind CSS 4, add the Zonvoir Table package to your source scanning configuration:

```css
@import "tailwindcss";

@source "../../node_modules/@zonvoir/inertia-table-vue/**/*.{js,vue}";
```

If you are using Tailwind CSS 3, add the package path to your `tailwind.config.js` `content` array:

```js
module.exports = {
  content: [
    './resources/**/*.blade.php',
    './resources/**/*.js',
    './resources/**/*.vue',
    './node_modules/@zonvoir/inertia-table-vue/**/*.{js,vue}',
  ],
};
```

This ensures Tailwind detects classes used by the Vue adapter when building your application's CSS.

## You're ready

Zonvoir Table is now installed.

Create your first table using the Artisan generator:

```bash
php artisan make:zon-table UsersTable --model=User
```

Then pass the generated table to an Inertia page:

```php
return inertia('Users', [
    'users' => UsersTable::make(),
]);
```

And render it with the Vue adapter:

```vue
<script setup lang="ts">
import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-vue';

defineProps<{
  users: TableResource;
}>();
</script>

<template>
  <ZonvoirTable :table="users" />
</template>
```

Continue to [Basic Usage](/core-concepts/basic-usage/) to learn how to configure your first table, or see [Generating Tables](/core-concepts/generate-tables/) for Artisan scaffolding options.
