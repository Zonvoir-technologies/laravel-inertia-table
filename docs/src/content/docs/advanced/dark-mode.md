---
title: Dark Mode Configuration
description: Enable and customize built-in dark mode themes and CSS classes for Zonvoir Table across Vue, React, and Svelte.
---

`config.darkMode` supports three color modes. The default is light, so a host page or operating-system preference cannot unexpectedly change the table. Choose dark or system mode explicitly when needed.

| Value | Behavior |
| --- | --- |
| `'light'` or `false` | Always light. This is the default. |
| `'dark'` or `true` | Always dark. |
| `'system'` | Reactively follows `prefers-color-scheme`. |

<div class="zv-lang-panel" data-zv-lang="vue">

~~~vue
<ZonvoirTable :table="employees" :config="{ darkMode: 'system' }" />
~~~

The boolean API remains available for reactive light/dark toggles:

~~~vue
<script setup lang="ts">
import { ref } from 'vue';

const checked = ref(false);
</script>

<template>
  <label class="flex items-center gap-2">
    <input v-model="checked" type="checkbox">
    Dark mode
  </label>

  <ZonvoirTable :table="employees" :config="{ darkMode: checked }" />
</template>
~~~

Vue unwraps refs in templates, so `checked` is passed as `true` or `false`. You can also pass a normal boolean or the equivalent `'light'` and `'dark'` strings.

~~~vue
<ZonvoirTable :table="employees" :config="{ darkMode: true }" />
~~~

## Custom dark theme

Pass an object when you need dark mode and custom class overrides. Overrides are merged with the defaults.

~~~vue
<ZonvoirTable
  :table="employees"
  :config="{
    darkMode: { mode: 'system' },
    classes: {
      rootDark: 'bg-zinc-950 text-zinc-100',
      headerCell: 'bg-zinc-900 text-zinc-100',
      bodyCell: 'bg-zinc-950 text-zinc-100'
    }
  }"
/>
~~~

</div>

<div class="zv-lang-panel" data-zv-lang="react">

~~~tsx
<ZonvoirTable table={employees} config={{ darkMode: 'system' }} />
~~~

The boolean API remains available for reactive light/dark toggles:

~~~tsx
import { useState } from 'react';
import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-react';

export default function EmployeesPage({ employees }: { employees: TableResource }) {
  const [checked, setChecked] = useState(false);

  return (
    <>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
        />
        Dark mode
      </label>

      <ZonvoirTable table={employees} config={{ darkMode: checked }} />
    </>
  );
}
~~~

## Custom dark theme

Pass an object when you need dark mode and custom class overrides. Overrides are merged with the defaults.

~~~tsx
<ZonvoirTable
  table={employees}
  config={{
    darkMode: { mode: 'system' },
    classes: {
      rootDark: 'bg-zinc-950 text-zinc-100',
      headerCell: 'bg-zinc-900 text-zinc-100',
      bodyCell: 'bg-zinc-950 text-zinc-100',
    },
  }}
/>
~~~

</div>

<div class="zv-lang-panel" data-zv-lang="svelte">

~~~svelte
<ZonvoirTable table={employees} config={{ darkMode: 'system' }} />
~~~

The boolean API remains available for reactive light/dark toggles:

~~~svelte
<script lang="ts">
  import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { employees }: { employees: TableResource } = $props();
  let checked = $state(false);
</script>

<label class="flex items-center gap-2">
  <input type="checkbox" bind:checked />
  Dark mode
</label>

<ZonvoirTable table={employees} config={{ darkMode: checked }} />
~~~

## Custom dark theme

Pass an object when you need dark mode and custom class overrides. Overrides are merged with the defaults.

~~~svelte
<ZonvoirTable
  table={employees}
  config={{
    darkMode: { mode: 'system' },
    classes: {
      rootDark: 'bg-zinc-950 text-zinc-100',
      headerCell: 'bg-zinc-900 text-zinc-100',
      bodyCell: 'bg-zinc-950 text-zinc-100',
    },
  }}
/>
~~~

</div>

For backward compatibility, `{ enabled: true }` maps to dark and `{ enabled: false }` maps to light. The table root receives `data-dark-mode="enabled"` only while the resolved mode is dark. The optional `darkMode.class` and `darkMode.attribute` values are exposed as `data-dark-class` and `data-dark-attribute` for application-level theme integrations.

Slot content belongs to your application. Add your own dark utilities when rendering custom headers, cells, or empty states.

See [Styling](/advanced/styling/) for all configurable classes and [Slots](/advanced/slots/) for custom markup.
