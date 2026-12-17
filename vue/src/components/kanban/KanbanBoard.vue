<script setup lang="ts">
import { computed, getCurrentInstance, ref, toRef } from 'vue';
import { useTableConfiguration } from '../../config/tableConfig';
import { useKanban } from '../../composables/useKanban';
import { normalizeTable } from '../../helpers/normalizeTable';
import { syncKanbanHistory } from '../../helpers/syncKanbanHistory';
import { openExternalUrl, safeNavigationUrl } from '../../helpers/safeUrl';
import { visitUrl } from '../../helpers/visitUrl';
import type {
  CardColumnUpdatedPayload,
  KanbanCardPayload,
  KanbanCardClickPayload,
  KanbanCardColumnClickPayload,
  KanbanColumnPayload,
  KanbanPayload,
  TableDefinition
} from '../../types/table';
import KanbanColumn from './KanbanColumn.vue';
import CommonIcon from '../Common/CommonIcon.vue';

export interface KanbanBoardProps {
  kanban: KanbanPayload;
  table?: TableDefinition;
  autoVisit?: boolean;
  hasCardClickListener?: boolean;
}

const props = withDefaults(defineProps<KanbanBoardProps>(), {
  table: undefined,
  autoVisit: true,
  hasCardClickListener: undefined,
});

const emit = defineEmits<{
  'card-move': [payload: { cardId: string | number; fromColumn: string; toColumn: string; card?: KanbanCardPayload }];
  'card-reorder': [payload: { column: string; ids: Array<string | number> }];
  'card-click': [payload: KanbanCardClickPayload];
  'card-column-click': [payload: KanbanCardColumnClickPayload];
  'card-column-updated': [payload: CardColumnUpdatedPayload];
  'column-reorder': [columnKeys: string[]];
  'load-more': [payload: { column: string; page: number }];
  'edit-error': [message: string];
  error: [error: string];
}>();

const tableConfig = useTableConfiguration();
const instance = getCurrentInstance();
const cardClickEnabled = computed(() => props.hasCardClickListener ?? Boolean(instance?.vnode.props?.onCardClick));
const kanbanProp = toRef(props, 'kanban');
let historySync: Promise<void> = Promise.resolve();

const resolvedTable = computed((): TableDefinition => {
  if (props.table) return props.table;
  return normalizeTable({
    name: props.kanban.name ?? '',
    columns: props.kanban.cardColumns ?? [],
    kanban: props.kanban,
    meta: { table: props.kanban.table },
  });
});

const kanbanDatasetKey = (): string => {
  const url = new URL(currentUrl(), typeof window === 'undefined' ? 'http://localhost' : window.location.origin);
  const columnsQueryBase = props.kanban.queryString?.columns ?? 'kanban[columns]';
  for (const key of [...url.searchParams.keys()]) {
    if (key.startsWith(`${columnsQueryBase}[`)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return `${url.pathname}?${url.searchParams}`;
};

const queueHistorySync = (columns: KanbanColumnPayload[]): Promise<void> => {
  historySync = historySync
    .catch(() => undefined)
    .then(() => syncKanbanHistory(props.kanban, resolvedTable.value, columns))
    .catch(() => undefined);
  return historySync;
};

const kanbanApi = useKanban(kanbanProp, {
  table: resolvedTable,
  useInertia: toRef(props, 'autoVisit'),
  dataKey: kanbanDatasetKey,
  onCardMoved: (payload) => emit('card-move', payload),
  onCardReordered: (payload) => emit('card-reorder', payload),
  onColumnsReordered: (columnKeys) => emit('column-reorder', columnKeys),
  onStateCommitted: (committedColumns) => queueHistorySync(committedColumns),
  onLoadMore: (payload) => handleLoadMore(payload),
  onError: (error) => emit('error', error),
});

const {
  columns,
  inFlightCardIds,
  errorMessage,
  statusMessage,
  canMove,
  canReorderCards,
  canReorderColumns,
  isValidDestination,
  updateCard,
  moveCard,
  reorderCards,
  reorderColumns,
  appendCards,
  loadMore,
  clearError,
} = kanbanApi;

// Card dragging state
const activeDragCardId = ref<string | number | null>(null);
const activeDragSourceColumn = ref<string | null>(null);
const activeDragCard = ref<KanbanCardPayload | null>(null);

// Column dragging state
const activeDragColumnKey = ref<string | null>(null);

// Column incremental loading state
const loadingColumns = ref<Set<string>>(new Set());
const pendingColumnLoads: Array<{ column: string; page: number }> = [];
let activeColumnLoad: { column: string; page: number } | null = null;

const isColumnValidDropTarget = (column: KanbanColumnPayload): boolean => {
  if (!activeDragCard.value) {
    return false;
  }

  if (activeDragSourceColumn.value === column.key) {
    // Within the same column: valid if reorder is enabled
    return canReorderCards.value && activeDragCard.value.allowed?.reorder !== false;
  }

  // Moving to different column: check move capability and destination
  return canMove.value && isValidDestination(activeDragCard.value, column.key);
};

const handleCardDragStart = (card: KanbanCardPayload, sourceColumnKey: string): void => {
  activeDragCardId.value = card.id;
  activeDragSourceColumn.value = sourceColumnKey;
  activeDragCard.value = card;
};

const handleCardDragEnd = (): void => {
  activeDragCardId.value = null;
  activeDragSourceColumn.value = null;
  activeDragCard.value = null;
};

const handleCardClick = async (payload: KanbanCardClickPayload): Promise<void> => {
  emit('card-click', payload);

  if (payload.event.defaultPrevented || !props.autoVisit) {
    return;
  }

  const configuredUrl = typeof payload.url === 'string'
    ? { url: payload.url }
    : payload.url;

  const safeUrl = safeNavigationUrl(configuredUrl?.url);
  if (!configuredUrl || !safeUrl || configuredUrl.disabled || configuredUrl.hidden) {
    return;
  }

  if (configuredUrl.target) {
    openExternalUrl(safeUrl, configuredUrl.target);
    return;
  }

  await historySync;

  visitUrl(safeUrl, {
    method: configuredUrl.method ?? 'get',
    preserveScroll: configuredUrl.preserveScroll ?? false,
    preserveState: configuredUrl.preserveState ?? false,
  });
};

const handleCardColumnUpdated = (payload: CardColumnUpdatedPayload): void => {
  const card = updateCard(payload.card.id, payload.column, payload.value, payload.image);
  if (card) emit('card-column-updated', { ...payload, card });
};

const handleCardMove = async (
  cardId: string | number,
  destinationColumnKey: string,
  targetIndex?: number
): Promise<void> => {
  await moveCard(cardId, destinationColumnKey, targetIndex);
  handleCardDragEnd();
};

const handleCardReorder = async (
  columnKey: string,
  newOrderIds: Array<string | number>
): Promise<void> => {
  await reorderCards(columnKey, newOrderIds);
  handleCardDragEnd();
};

const handleColumnDragStart = (_event: DragEvent, columnKey: string): void => {
  activeDragColumnKey.value = columnKey;
};

const handleColumnDragEnd = (): void => {
  activeDragColumnKey.value = null;
};

const handleColumnDrop = async (
  targetColumnKey: string,
  position: 'left' | 'right'
): Promise<void> => {
  const sourceKey = activeDragColumnKey.value;
  activeDragColumnKey.value = null;

  if (!sourceKey || sourceKey === targetColumnKey) {
    return;
  }

  const currentKeys = columns.value.map((c) => c.key);
  const fromIndex = currentKeys.indexOf(sourceKey);
  let toIndex = currentKeys.indexOf(targetColumnKey);

  if (fromIndex === -1 || toIndex === -1) {
    return;
  }

  if (position === 'right' && fromIndex < toIndex) {
    // toIndex stays
  } else if (position === 'right' && fromIndex > toIndex) {
    toIndex += 1;
  } else if (position === 'left' && fromIndex < toIndex) {
    toIndex -= 1;
  }

  const newKeys = [...currentKeys];
  const [removed] = newKeys.splice(fromIndex, 1);
  newKeys.splice(toIndex, 0, removed);

  await reorderColumns(newKeys);
};

function currentUrl(): string {
  return typeof window === 'undefined' ? '/' : `${window.location.pathname}${window.location.search}`;
}

const visitNextColumnPage = (): void => {
  if (activeColumnLoad !== null) {
    return;
  }

  const payload = pendingColumnLoads.shift();
  if (!payload) {
    return;
  }

  const column = columns.value.find((item) => item.key === payload.column);
  if (!column || !column.pagination.hasMore || column.pagination.page >= payload.page) {
    loadingColumns.value.delete(payload.column);
    visitNextColumnPage();
    return;
  }

  activeColumnLoad = payload;

  const url = new URL(currentUrl(), typeof window === 'undefined' ? 'http://localhost' : window.location.origin);
  const columnsQueryBase = props.kanban.queryString?.columns ?? 'kanban[columns]';
  url.searchParams.set(`${columnsQueryBase}[${payload.column}][page]`, String(payload.page));

  visitUrl(`${url.pathname}${url.search}`, {
    preserveState: true,
    preserveScroll: true,
    preserveUrl: true,
    onFinish: () => {
      loadingColumns.value.delete(payload.column);
      activeColumnLoad = null;
      visitNextColumnPage();
    },
  });
};

const handleLoadMore = (payload: { column: string; page: number }): void => {
  if (
    (activeColumnLoad?.column === payload.column && activeColumnLoad.page === payload.page)
    || pendingColumnLoads.some((item) => item.column === payload.column)
  ) {
    return;
  }

  emit('load-more', payload);

  if (!props.autoVisit) {
    return;
  }

  pendingColumnLoads.push(payload);
  loadingColumns.value.add(payload.column);
  visitNextColumnPage();
};

defineExpose({
  columns,
  moveCard,
  reorderCards,
  reorderColumns,
  updateCard,
  loadMore,
  appendCards,
  clearError,
});
</script>

<template>
  <div
    class="relative w-full"
    data-test="kanban-board"
  >
    <!-- Screen reader live announcement region -->
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      class="sr-only"
    >
      {{ statusMessage }}
    </div>

    <!-- Error message banner -->
    <div
      v-if="errorMessage"
      class="mb-3 flex items-center justify-between rounded-md bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-900/60 dark:text-rose-300"
      data-test="kanban-error-banner"
      role="alert"
    >
      <div class="flex items-center gap-2">
        <CommonIcon icon="heroicons:exclamation-circle" class="h-4 w-4 flex-shrink-0" />
        <span>{{ errorMessage }}</span>
      </div>
      <button
        type="button"
        class="ml-2 font-semibold hover:underline cursor-pointer"
        aria-label="Dismiss error"
        @click="clearError"
      >
        Dismiss
      </button>
    </div>

    <!-- Columns horizontal scrolling board -->
    <div
      :class="tableConfig.classes.kanbanBoard"
      role="region"
      aria-label="Kanban board"
      data-test="kanban-board-columns"
    >
      <template v-for="column in columns" :key="column.key">
        <slot name="column" :column="column">
          <KanbanColumn
            :column="column"
            :all-columns="columns"
            :table="resolvedTable"
            :empty-state="kanban.emptyState"
            :can-move="canMove"
            :can-reorder-cards="canReorderCards"
            :can-reorder-columns="canReorderColumns"
            :is-valid-drop-target="isColumnValidDropTarget(column)"
            :active-drag-card-id="activeDragCardId"
            :in-flight-card-ids="inFlightCardIds"
            :is-dragging-column="activeDragColumnKey === column.key"
            :is-loading-more="loadingColumns.has(column.key)"
            :pagination-mode="kanban.paginationMode ?? 'infinite'"
            :auto-visit="autoVisit"
            :has-card-click-listener="cardClickEnabled"
            @card-move="(cardId, destKey, targetIdx) => handleCardMove(cardId, destKey, targetIdx)"
            @card-reorder="(ids) => handleCardReorder(column.key, ids)"
            @card-dragstart="handleCardDragStart"
            @card-dragend="handleCardDragEnd"
            @card-click="handleCardClick"
            @card-column-click="(payload) => emit('card-column-click', payload)"
            @card-column-updated="handleCardColumnUpdated"
            @edit-error="(message) => emit('edit-error', message)"
            @column-drop="handleColumnDrop"
            @column-dragstart="handleColumnDragStart"
            @column-dragend="handleColumnDragEnd"
            @load-more="loadMore(column.key)"
          >
            <template #header="slotProps">
              <slot name="header" v-bind="slotProps" />
            </template>
            <template #card="slotProps">
              <slot
                name="card"
                v-bind="slotProps"
              />
            </template>
            <template #empty="slotProps">
              <slot name="empty" v-bind="slotProps" />
            </template>
            <template #footer="slotProps">
              <slot name="footer" v-bind="slotProps" />
            </template>
          </KanbanColumn>
        </slot>
      </template>
    </div>
  </div>
</template>
