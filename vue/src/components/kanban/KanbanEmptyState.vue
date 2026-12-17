<script setup lang="ts">
import { computed } from 'vue';
import { useTableConfiguration } from '../../config/tableConfig';
import type { TableAction, TableDefinition } from '../../types/table';
import CommonIcon from '../Common/CommonIcon.vue';
import TableActions from '../TableActions.vue';

export interface KanbanEmptyStateProps {
  title?: string | null;
  message?: string | null;
  icon?: string | null;
  action?: TableAction | null;
  table?: TableDefinition;
}

const props = withDefaults(defineProps<KanbanEmptyStateProps>(), {
  title: null,
  message: null,
  icon: 'heroicons:inbox',
  action: null,
  table: undefined,
});

const tableConfig = useTableConfiguration();

const resolvedTitle = computed((): string => {
  return props.title ?? tableConfig.value.labels.noCards ?? 'No cards in this column';
});
</script>

<template>
  <div
    :class="tableConfig.classes.kanbanEmptyState"
    data-test="kanban-empty-state"
  >
    <slot>
      <CommonIcon
        v-if="icon"
        :icon="icon"
        class="mb-1.5 h-6 w-6 opacity-40"
        aria-hidden="true"
      />
      <p class="font-medium">{{ resolvedTitle }}</p>
      <p v-if="message" class="mt-0.5 text-[11px] opacity-75">{{ message }}</p>
      <div v-if="action" class="mt-4">
        <TableActions
          v-if="action"
          :actions="[action]"
          :table="table"
        />
      </div>
    </slot>
  </div>
</template>
