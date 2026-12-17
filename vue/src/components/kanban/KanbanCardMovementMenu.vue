<script setup lang="ts">
import { useTableConfiguration } from '../../config/tableConfig';
import type { KanbanColumnPayload } from '../../types/table';
import CommonIcon from '../Common/CommonIcon.vue';

defineProps<{
  destinations: KanbanColumnPayload[];
  canReorder: boolean;
}>();

const emit = defineEmits<{
  'move-to': [destinationKey: string];
  'move-up': [];
  'move-down': [];
}>();

const tableConfig = useTableConfiguration();
</script>

<template>
  <div class="py-1 min-w-[140px]" @click.stop>
    <template v-if="destinations.length">
      <div class="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {{ tableConfig.labels.moveCard ?? 'Move to' }}
      </div>
      <button
        v-for="destination in destinations"
        :key="destination.key"
        type="button"
        class="flex w-full items-center px-3 py-1.5 text-xs text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        :data-test="`move-to-${destination.key}`"
        @click="emit('move-to', destination.key)"
      >
        {{ destination.label }}
      </button>
    </template>

    <template v-if="canReorder">
      <div v-if="destinations.length" class="my-1 border-t border-slate-100 dark:border-slate-800"></div>
      <button
        type="button"
        class="flex w-full items-center px-3 py-1.5 text-xs text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        data-test="move-card-up"
        @click="emit('move-up')"
      >
        <CommonIcon icon="heroicons:arrow-up" class="mr-1.5 h-3 w-3" />
        Move up
      </button>
      <button
        type="button"
        class="flex w-full items-center px-3 py-1.5 text-xs text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        data-test="move-card-down"
        @click="emit('move-down')"
      >
        <CommonIcon icon="heroicons:arrow-down" class="mr-1.5 h-3 w-3" />
        Move down
      </button>
    </template>
  </div>
</template>
