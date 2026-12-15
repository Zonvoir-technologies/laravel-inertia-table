<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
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
import KanbanCard from './KanbanCard.vue';
import KanbanEmptyState from './KanbanEmptyState.vue';
import CommonIcon from '../Common/CommonIcon.vue';

export interface KanbanCardListProps {
  column: KanbanColumnPayload;
  allColumns?: KanbanColumnPayload[];
  table?: TableDefinition;
  emptyState?: false | TableEmptyState;
  canMove?: boolean;
  canReorder?: boolean;
  isValidDropTarget?: boolean;
  activeDragCardId?: string | number | null;
  inFlightCardIds?: Set<string>;
  isLoadingMore?: boolean;
  paginationMode?: KanbanPaginationMode;
  autoVisit?: boolean;
  hasCardClickListener?: boolean;
}

const props = withDefaults(defineProps<KanbanCardListProps>(), {
  allColumns: () => [],
  table: undefined,
  emptyState: false,
  canMove: true,
  canReorder: false,
  isValidDropTarget: false,
  activeDragCardId: null,
  inFlightCardIds: () => new Set(),
  isLoadingMore: false,
  paginationMode: 'infinite',
  autoVisit: true,
  hasCardClickListener: undefined,
});

const emit = defineEmits<{
  'card-move': [cardId: string | number, destinationKey: string, targetIndex?: number];
  'card-reorder': [cardIds: Array<string | number>];
  'card-dragstart': [card: KanbanCardPayload, columnKey: string];
  'card-dragend': [];
  'card-click': [payload: KanbanCardClickPayload];
  'card-column-click': [payload: KanbanCardColumnClickPayload];
  'card-column-updated': [payload: CardColumnUpdatedPayload];
  'edit-error': [message: string];
  'load-more': [];
}>();

const tableConfig = useTableConfiguration();
const instance = getCurrentInstance();
const cardClickEnabled = computed(() => props.hasCardClickListener ?? Boolean(instance?.vnode.props?.onCardClick));
const isDragOverList = ref(false);
const dropTargetCardId = ref<string | number | null>(null);
const dropPosition = ref<'top' | 'bottom' | null>(null);
const cardListElement = ref<HTMLElement | null>(null);
const infiniteScrollSentinel = ref<HTMLElement | null>(null);
const infiniteLoadRequested = ref(false);
let infiniteScrollObserver: IntersectionObserver | null = null;

const cards = computed((): KanbanCardPayload[] => props.column.cards || []);
const hasCards = computed((): boolean => cards.value.length > 0);
const configuredEmptyState = computed((): TableEmptyState => props.emptyState || {});
const canDragCard = (card: KanbanCardPayload): boolean => {
  if (props.inFlightCardIds.has(String(card.id))) return false;
  if (props.canReorder && card.allowed?.reorder !== false) return true;
  if (!props.canMove) return false;

  const destinations = card.allowed?.destinations;
  if (!props.allColumns.length) return destinations?.some((key) => key !== props.column.key) ?? true;

  return props.allColumns.some(({ key }) => key !== props.column.key && (destinations?.includes(key) ?? true));
};

const disconnectInfiniteScroll = (): void => {
  infiniteScrollObserver?.disconnect();
  infiniteScrollObserver = null;
};

const setupInfiniteScroll = (): void => {
  disconnectInfiniteScroll();

  if (
    props.paginationMode !== 'infinite'
    || !props.column.pagination?.hasMore
    || !infiniteScrollSentinel.value
    || typeof IntersectionObserver === 'undefined'
  ) {
    return;
  }

  infiniteScrollObserver = new IntersectionObserver(
    (entries) => {
      const isIntersecting = entries.some((entry) => entry.isIntersecting);
      if (!isIntersecting) {
        infiniteLoadRequested.value = false;
        return;
      }

      if (
        !props.isLoadingMore
        && !infiniteLoadRequested.value
      ) {
        infiniteLoadRequested.value = true;
        emit('load-more');
      }
    },
    {
      root: cardListElement.value,
      rootMargin: '0px 0px 200px 0px',
      threshold: 0.01,
    }
  );

  infiniteScrollObserver.observe(infiniteScrollSentinel.value);
};

watch(
  () => [
    props.paginationMode,
    props.column.pagination?.page,
    props.column.pagination?.hasMore,
    props.isLoadingMore,
  ] as const,
  async ([, page, hasMore, isLoadingMore], [, previousPage]) => {
    if (page !== previousPage || !hasMore) {
      infiniteLoadRequested.value = false;
    }
    if (isLoadingMore) return;
    await nextTick();
    setupInfiniteScroll();
  }
);

onMounted(setupInfiniteScroll);
onBeforeUnmount(disconnectInfiniteScroll);

const handleListDragOver = (event: DragEvent): void => {
  if (!props.isValidDropTarget) {
    return;
  }
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  isDragOverList.value = true;
};

const handleListDragLeave = (event: DragEvent): void => {
  const currentTarget = event.currentTarget as HTMLElement | null;
  const relatedTarget = event.relatedTarget as Node | null;
  if (!currentTarget || (relatedTarget && currentTarget.contains(relatedTarget))) {
    return;
  }
  isDragOverList.value = false;
  dropTargetCardId.value = null;
  dropPosition.value = null;
};

const handleCardDragOver = (event: DragEvent, targetCard: KanbanCardPayload): void => {
  if (!props.isValidDropTarget) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';

  dropTargetCardId.value = targetCard.id;

  const cardElement = event.currentTarget as HTMLElement | null;
  if (cardElement) {
    const rect = cardElement.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    dropPosition.value = event.clientY < midY ? 'top' : 'bottom';
  }
};

const handleCardDragLeave = (_event: DragEvent, targetCard: KanbanCardPayload): void => {
  if (dropTargetCardId.value === targetCard.id) {
    dropTargetCardId.value = null;
    dropPosition.value = null;
  }
};

const handleDrop = (event: DragEvent): void => {
  event.preventDefault();
  event.stopPropagation();
  isDragOverList.value = false;

  const cardId = event.dataTransfer?.getData('text/plain') || props.activeDragCardId;
  if (!props.isValidDropTarget || cardId == null || cardId === ''
    || String(cardId) !== String(props.activeDragCardId) || props.inFlightCardIds.has(String(cardId))) {
    dropTargetCardId.value = null;
    dropPosition.value = null;
    return;
  }

  const rawCardMeta = event.dataTransfer?.getData('application/x-zonvoir-kanban-card');
  let sourceColumn = props.column.key;
  if (rawCardMeta) {
    try {
      const parsed = JSON.parse(rawCardMeta);
      sourceColumn = parsed.sourceColumn || sourceColumn;
    } catch {
      // ignore
    }
  }

  const isSameColumn = sourceColumn === props.column.key;

  if (isSameColumn) {
    // Reorder within column
    const sourceCard = cards.value.find((card) => String(card.id) === String(cardId));
    if (props.canReorder && sourceCard && sourceCard.allowed?.reorder !== false
      && dropTargetCardId.value !== null && String(dropTargetCardId.value) !== String(cardId)) {
      const currentIds = cards.value.map((c) => c.id);
      const fromIndex = currentIds.findIndex((id) => String(id) === String(cardId));
      let toIndex = currentIds.findIndex((id) => String(id) === String(dropTargetCardId.value));

      if (fromIndex !== -1 && toIndex !== -1) {
        if (dropPosition.value === 'bottom' && fromIndex < toIndex) {
          // toIndex stays
        } else if (dropPosition.value === 'bottom' && fromIndex > toIndex) {
          toIndex += 1;
        } else if (dropPosition.value === 'top' && fromIndex < toIndex) {
          toIndex -= 1;
        }

        const newOrder = [...currentIds];
        const [removed] = newOrder.splice(fromIndex, 1);
        newOrder.splice(toIndex, 0, removed);

        emit('card-reorder', newOrder);
      }
    }
  } else {
    // Move from another column
    let targetIndex: number | undefined;
    if (dropTargetCardId.value !== null) {
      const idx = cards.value.findIndex((c) => String(c.id) === String(dropTargetCardId.value));
      if (idx !== -1) {
        targetIndex = dropPosition.value === 'bottom' ? idx + 1 : idx;
      }
    }

    emit('card-move', cardId, props.column.key, targetIndex);
  }

  dropTargetCardId.value = null;
  dropPosition.value = null;
};

const handleMoveCardUp = (cardIndex: number): void => {
  if (cardIndex <= 0) return;
  const currentIds = cards.value.map((c) => c.id);
  const newOrder = [...currentIds];
  const [card] = newOrder.splice(cardIndex, 1);
  newOrder.splice(cardIndex - 1, 0, card);
  emit('card-reorder', newOrder);
};

const handleMoveCardDown = (cardIndex: number): void => {
  if (cardIndex >= cards.value.length - 1) return;
  const currentIds = cards.value.map((c) => c.id);
  const newOrder = [...currentIds];
  const [card] = newOrder.splice(cardIndex, 1);
  newOrder.splice(cardIndex + 1, 0, card);
  emit('card-reorder', newOrder);
};

const handleCardDragStart = (event: DragEvent, card: KanbanCardPayload): void => {
  if (!canDragCard(card)) {
    event.preventDefault();
    return;
  }

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(card.id));
    event.dataTransfer.setData('application/x-zonvoir-kanban-card', JSON.stringify({
      id: card.id,
      sourceColumn: props.column.key,
    }));
  }

  emit('card-dragstart', card, props.column.key);
};

const handleCardDragEnd = (): void => {
  dropTargetCardId.value = null;
  dropPosition.value = null;
  emit('card-dragend');
};
</script>

<template>
  <div
    ref="cardListElement"
    :class="[
      tableConfig.classes.kanbanCardList,
      isDragOverList && isValidDropTarget ? tableConfig.classes.kanbanCardListDropTarget : ''
    ]"
    data-test="kanban-card-list"
    @dragover="handleListDragOver"
    @dragleave="handleListDragLeave"
    @drop="handleDrop"
  >
    <!-- Cards -->
    <template v-if="hasCards">
      <template v-for="(card, index) in cards" :key="card.id">
        <slot
          name="card"
          :card="card"
          :column="column"
          :all-columns="allColumns"
          :table="table"
          :draggable="canDragCard(card)"
          :is-dragging="String(activeDragCardId) === String(card.id)"
          :is-in-flight="inFlightCardIds.has(String(card.id))"
          :on-dragstart="(event: DragEvent) => handleCardDragStart(event, card)"
          :on-dragend="handleCardDragEnd"
          :on-dragover="(event: DragEvent) => handleCardDragOver(event, card)"
          :on-dragleave="(event: DragEvent) => handleCardDragLeave(event, card)"
          :drag-props="{
            draggable: canDragCard(card),
            onDragstart: (event: DragEvent) => handleCardDragStart(event, card),
            onDragend: handleCardDragEnd,
          }"
          :on-click="(event: MouseEvent | KeyboardEvent) => emit('card-click', { row: card, cardId: card.id, columnId: column.key, url: card._url ?? null, event })"
        >
          <KanbanCard
            :card="card"
            :column="column"
            :all-columns="allColumns"
            :table="table"
            :auto-visit="autoVisit"
            :draggable="canDragCard(card)"
            :has-click-listener="cardClickEnabled"
            :is-dragging="String(activeDragCardId) === String(card.id)"
            :is-drop-top="String(dropTargetCardId) === String(card.id) && dropPosition === 'top'"
            :is-drop-bottom="String(dropTargetCardId) === String(card.id) && dropPosition === 'bottom'"
            :can-reorder="canReorder"
            :is-in-flight="inFlightCardIds.has(String(card.id))"
            @dragstart="handleCardDragStart($event, card)"
            @dragend="handleCardDragEnd"
            @dragover="handleCardDragOver($event, card)"
            @dragleave="handleCardDragLeave($event, card)"
            @move-to="(destKey) => emit('card-move', card.id, destKey, undefined)"
            @move-up="handleMoveCardUp(index)"
            @move-down="handleMoveCardDown(index)"
            @click="(event) => emit('card-click', { row: card, cardId: card.id, columnId: column.key, url: card._url ?? null, event })"
            @column-click="(payload) => emit('card-column-click', payload)"
            @column-updated="(payload) => emit('card-column-updated', payload)"
            @edit-error="(message) => emit('edit-error', message)"
          />
        </slot>
      </template>
    </template>

    <!-- Empty State -->
    <template v-else>
      <slot name="empty" :column="column" :empty-state="configuredEmptyState">
        <KanbanEmptyState
          :title="configuredEmptyState.title"
          :message="configuredEmptyState.message"
          :icon="configuredEmptyState.icon"
          :action="configuredEmptyState.action"
          :table="table"
        />
      </slot>
    </template>

    <!-- Automatic per-column infinite loading -->
    <div
      v-if="paginationMode === 'infinite' && column.pagination?.hasMore"
      ref="infiniteScrollSentinel"
      class="flex min-h-8 items-center justify-center py-2 text-xs text-slate-500 dark:text-slate-400"
      data-test="kanban-infinite-scroll-sentinel"
      aria-live="polite"
    >
      <span v-if="isLoadingMore" class="inline-flex items-center gap-1.5">
        <CommonIcon icon="heroicons:arrow-path" class="h-3 w-3 animate-spin" />
        {{ tableConfig.labels.loadingCards ?? 'Loading cards...' }}
      </span>
    </div>

    <!-- Manual incremental loading -->
    <button
      v-if="column.pagination?.hasMore && (paginationMode === 'load-more' || (infiniteLoadRequested && !isLoadingMore))"
      type="button"
      :class="tableConfig.classes.kanbanLoadMoreButton"
      :disabled="isLoadingMore"
      data-test="kanban-load-more"
      @click="emit('load-more')"
    >
      <span v-if="isLoadingMore" class="inline-flex items-center gap-1.5">
        <CommonIcon icon="heroicons:arrow-path" class="h-3 w-3 animate-spin" />
        {{ tableConfig.labels.loadingCards ?? 'Loading cards...' }}
      </span>
      <span v-else class="inline-flex items-center gap-1.5">
        <CommonIcon icon="heroicons:arrow-down" class="h-3 w-3" />
        {{ tableConfig.labels.loadMore ?? 'Load more' }}
      </span>
    </button>
  </div>
</template>
