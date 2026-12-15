<script setup lang="ts">
import { computed, getCurrentInstance, ref } from 'vue';
import { useTableConfiguration } from '../../config/tableConfig';
import type {
  CardColumnUpdatedPayload,
  KanbanCardPayload,
  KanbanCardColumnClickPayload,
  KanbanCardClickPayload,
  KanbanColumnPayload,
  KanbanPaginationMode,
  TableDefinition,
  TableEmptyState
} from '../../types/table';
import KanbanCardList from './KanbanCardList.vue';
import CommonIcon from '../Common/CommonIcon.vue';
import CommonBadge from '../Common/CommonBadge.vue';

export interface KanbanColumnProps {
  column: KanbanColumnPayload;
  allColumns?: KanbanColumnPayload[];
  table?: TableDefinition;
  emptyState?: false | TableEmptyState;
  canMove?: boolean;
  canReorderCards?: boolean;
  canReorderColumns?: boolean;
  isValidDropTarget?: boolean;
  activeDragCardId?: string | number | null;
  inFlightCardIds?: Set<string>;
  isDraggingColumn?: boolean;
  isLoadingMore?: boolean;
  paginationMode?: KanbanPaginationMode;
  autoVisit?: boolean;
  hasCardClickListener?: boolean;
}

const props = withDefaults(defineProps<KanbanColumnProps>(), {
  allColumns: () => [],
  table: undefined,
  emptyState: false,
  canMove: true,
  canReorderCards: false,
  canReorderColumns: false,
  isValidDropTarget: false,
  activeDragCardId: null,
  inFlightCardIds: () => new Set(),
  isDraggingColumn: false,
  isLoadingMore: false,
  paginationMode: 'infinite',
  autoVisit: true,
  hasCardClickListener: undefined,
});

const instance = getCurrentInstance();
const cardClickEnabled = computed(() => props.hasCardClickListener ?? Boolean(instance?.vnode.props?.onCardClick));

const emit = defineEmits<{
  'card-move': [cardId: string | number, destinationKey: string, targetIndex?: number];
  'card-reorder': [cardIds: Array<string | number>];
  'card-dragstart': [card: KanbanCardPayload, columnKey: string];
  'card-dragend': [];
  'card-click': [payload: KanbanCardClickPayload];
  'card-column-click': [payload: KanbanCardColumnClickPayload];
  'card-column-updated': [payload: CardColumnUpdatedPayload];
  'edit-error': [message: string];
  'column-drop': [targetColumnKey: string, position: 'left' | 'right'];
  'column-dragstart': [event: DragEvent, columnKey: string];
  'column-dragend': [event: DragEvent];
  'load-more': [];
}>();

const tableConfig = useTableConfiguration();
const columnDropPosition = ref<'left' | 'right' | null>(null);

const metaBadges = computed((): Array<{ key: string; value: string }> => {
  if (!props.column.meta || typeof props.column.meta !== 'object') {
    return [];
  }
  return Object.entries(props.column.meta)
    .filter(([, val]) => val !== null && val !== undefined && val !== '')
    .map(([key, value]) => ({
      key,
      value: typeof value === 'object' ? JSON.stringify(value) : String(value),
    }));
});

const handleHeaderDragStart = (event: DragEvent): void => {
  if (!props.canReorderColumns) {
    event.preventDefault();
    return;
  }
  event.stopPropagation();
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('application/x-zonvoir-kanban-column', props.column.key);
  }
  emit('column-dragstart', event, props.column.key);
};

const handleHeaderDragEnd = (event: DragEvent): void => {
  emit('column-dragend', event);
};

const handleColumnDragOver = (event: DragEvent): void => {
  if (!props.canReorderColumns) {
    return;
  }

  const isColumnDrag = event.dataTransfer?.types.includes('application/x-zonvoir-kanban-column');
  if (!isColumnDrag) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';

  const colElement = event.currentTarget as HTMLElement | null;
  if (colElement) {
    const rect = colElement.getBoundingClientRect();
    const midX = rect.left + rect.width / 2;
    columnDropPosition.value = event.clientX < midX ? 'left' : 'right';
  }
};

const handleColumnDragLeave = (event: DragEvent): void => {
  const currentTarget = event.currentTarget as HTMLElement | null;
  const relatedTarget = event.relatedTarget as Node | null;
  if (!currentTarget || (relatedTarget && currentTarget.contains(relatedTarget))) {
    return;
  }
  columnDropPosition.value = null;
};

const handleColumnDrop = (event: DragEvent): void => {
  const sourceColumnKey = event.dataTransfer?.getData('application/x-zonvoir-kanban-column');
  if (!sourceColumnKey || sourceColumnKey === props.column.key) {
    columnDropPosition.value = null;
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  const position = columnDropPosition.value || 'right';
  columnDropPosition.value = null;

  emit('column-drop', props.column.key, position);
};
</script>

<template>
  <div
    :class="[
      tableConfig.classes.kanbanColumn,
      isDraggingColumn ? tableConfig.classes.kanbanColumnDragging : '',
      columnDropPosition === 'left' ? 'border-l-4 border-l-primary-500' : '',
      columnDropPosition === 'right' ? 'border-r-4 border-r-primary-500' : '',
    ]"
    :data-column-key="column.key"
    :data-test="`kanban-column-${column.key}`"
    role="region"
    :aria-label="`${column.label} column, metric ${column.metric}`"
    @dragover="handleColumnDragOver"
    @dragleave="handleColumnDragLeave"
    @drop="handleColumnDrop"
  >
    <!-- Column Header -->
    <slot name="header" :column="column">
      <div
        :class="tableConfig.classes.kanbanColumnHeader"
        :draggable="canReorderColumns"
        data-test="kanban-column-header"
        @dragstart="handleHeaderDragStart"
        @dragend="handleHeaderDragEnd"
      >
        <div :class="tableConfig.classes.kanbanColumnTitle">
          <CommonIcon
            v-if="canReorderColumns && tableConfig.icons.columnDragHandle"
            :icon="tableConfig.icons.columnDragHandle"
            class="h-4 w-4 cursor-grab text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            data-test="column-drag-handle"
            aria-hidden="true"
          />
          <span class="truncate">{{ column.label }}</span>
          <span
            :class="tableConfig.classes.kanbanColumnCount"
            data-test="column-metric"
          >
            {{ column.metric }}
          </span>
        </div>

        <!-- Optional Column Meta -->
        <div v-if="metaBadges.length > 0" class="flex items-center gap-1">
          <CommonBadge
            v-for="meta in metaBadges"
            :key="meta.key"
            size="xs"
            variant="outline"
            :data-test="`col-meta-${meta.key}`"
          >
            {{ meta.value }}
          </CommonBadge>
        </div>
      </div>
    </slot>

    <!-- Cards List -->
    <KanbanCardList
      :column="column"
      :all-columns="allColumns"
      :table="table"
      :empty-state="emptyState"
      :can-move="canMove"
      :can-reorder="canReorderCards"
      :is-valid-drop-target="isValidDropTarget"
      :active-drag-card-id="activeDragCardId"
      :in-flight-card-ids="inFlightCardIds"
      :is-loading-more="isLoadingMore"
      :pagination-mode="paginationMode"
      :auto-visit="autoVisit"
      :has-card-click-listener="cardClickEnabled"
      @card-move="(cardId, destKey, targetIdx) => emit('card-move', cardId, destKey, targetIdx)"
      @card-reorder="(ids) => emit('card-reorder', ids)"
      @card-dragstart="(card, colKey) => emit('card-dragstart', card, colKey)"
      @card-dragend="emit('card-dragend')"
      @card-click="(payload) => emit('card-click', payload)"
      @card-column-click="(payload) => emit('card-column-click', payload)"
      @card-column-updated="(payload) => emit('card-column-updated', payload)"
      @edit-error="(message) => emit('edit-error', message)"
      @load-more="emit('load-more')"
    >
      <template #card="slotProps">
        <slot name="card" v-bind="slotProps" />
      </template>
      <template #empty="slotProps">
        <slot name="empty" v-bind="slotProps" />
      </template>
    </KanbanCardList>

    <!-- Column Footer slot -->
    <slot name="footer" :column="column" />
  </div>
</template>
