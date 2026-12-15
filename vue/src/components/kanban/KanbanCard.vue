<script setup lang="ts">
import { computed, getCurrentInstance, ref, watch } from 'vue';
import { useTableConfiguration } from '../../config/tableConfig';
import type {
  CardColumnUpdatedPayload,
  KanbanCardPayload,
  KanbanCardColumnClickPayload,
  KanbanColumnPayload,
  ImageConfig,
  TableCellValue,
  TableColumn,
  TableDefinition,
  TableRow
} from '../../types/table';
import CommonIcon from '../Common/CommonIcon.vue';
import CommonDropdown from '../Common/CommonDropdown.vue';
import TableActions from '../TableActions.vue';
import CellValue from '../CellValue.vue';
import EditableValue from '../EditableValue.vue';
import KanbanCardMovementMenu from './KanbanCardMovementMenu.vue';
import { safeImageUrl } from '../../helpers/safeUrl';

export interface KanbanCardProps {
  card: KanbanCardPayload;
  column: KanbanColumnPayload;
  allColumns?: KanbanColumnPayload[];
  table?: TableDefinition;
  draggable?: boolean;
  isDragging?: boolean;
  isDropTop?: boolean;
  isDropBottom?: boolean;
  canReorder?: boolean;
  isInFlight?: boolean;
  autoVisit?: boolean;
  hasClickListener?: boolean;
}

const props = withDefaults(defineProps<KanbanCardProps>(), {
  allColumns: () => [],
  table: undefined,
  draggable: false,
  isDragging: false,
  isDropTop: false,
  isDropBottom: false,
  canReorder: false,
  isInFlight: false,
  autoVisit: true,
  hasClickListener: undefined,
});

const emit = defineEmits<{
  'move-to': [destinationKey: string];
  'move-up': [];
  'move-down': [];
  dragstart: [event: DragEvent];
  dragend: [event: DragEvent];
  dragover: [event: DragEvent];
  drop: [event: DragEvent];
  click: [event: MouseEvent | KeyboardEvent];
  'column-click': [payload: KanbanCardColumnClickPayload];
  'column-updated': [payload: CardColumnUpdatedPayload];
  'edit-error': [message: string];
}>();

const tableConfig = useTableConfiguration();
const avatarFailed = ref(false);
const wasDragged = ref(false);
const safeAvatarUrl = computed((): string | null => safeImageUrl(props.card.avatar == null ? null : String(props.card.avatar)));

const displayTitle = computed((): string => {
  const title = String(props.card.title ?? '').trim();
  return title || `Card ${props.card.id}`;
});

const avatarInitials = computed((): string => displayTitle.value
  .split(/\s+/)
  .slice(0, 2)
  .map((part) => part.charAt(0))
  .join('')
  .toUpperCase());

const instance = getCurrentInstance();
const clickable = computed(() => Boolean(props.card._url)
  || (props.hasClickListener ?? Boolean(instance?.vnode.props?.onClick)));
const visitOnEdit = computed(() => props.autoVisit
  && props.column.pagination.page <= 1
  && !props.allColumns.some((column) => column.pagination.page > 1));
const unsafeRowKeys = new Set(['__proto__', 'prototype', 'constructor', '_edit_key', '_primary_key', '_column_editing', '_column_images', '_actions']);
const safeAttribute = (value: string): string | null => value && !unsafeRowKeys.has(value) ? value : null;
const titleColumn = computed((): TableColumn | null => props.table?.kanban?.titleColumn ?? null);
const descriptionColumn = computed((): TableColumn | null => props.table?.kanban?.descriptionColumn ?? null);
const avatarColumn = computed((): TableColumn | null => props.table?.kanban?.avatarColumn ?? null);
const titleAttribute = computed((): string | null => titleColumn.value ? safeAttribute(columnKey(titleColumn.value)) : null);
const descriptionAttribute = computed((): string | null => descriptionColumn.value ? safeAttribute(columnKey(descriptionColumn.value)) : null);
const avatarAttribute = computed((): string | null => avatarColumn.value ? safeAttribute(columnKey(avatarColumn.value)) : null);

const cardValues = computed((): Record<string, TableCellValue> => {
  return Object.fromEntries(
    Object.entries(props.card.values ?? {}).filter(([key]) => !unsafeRowKeys.has(key)),
  );
});

const cardAsRow = computed((): TableRow => {
  const row: TableRow = {
    id: props.card.id,
    _edit_key: props.card._edit_key ?? props.card.id,
    ...cardValues.value,
    title: props.card.title,
    description: props.card.description,
    avatar: props.card.avatar,
    group: props.card.group,
    _primary_key: props.card._edit_key ?? props.card.id,
    _url: props.card._url,
    _column_images: props.card._column_images ?? {},
    _column_editing: props.card._column_editing ?? {},
    _actions: props.card.actions ?? [],
  };
  if (titleAttribute.value && !Object.prototype.hasOwnProperty.call(cardValues.value, titleAttribute.value)) {
    row[titleAttribute.value] = props.card.title ?? null;
  }
  if (descriptionAttribute.value && !Object.prototype.hasOwnProperty.call(cardValues.value, descriptionAttribute.value)) {
    row[descriptionAttribute.value] = props.card.description ?? null;
  }
  if (avatarAttribute.value && !Object.prototype.hasOwnProperty.call(cardValues.value, avatarAttribute.value)) {
    row[avatarAttribute.value] = props.card.avatar ?? null;
  }
  return row;
});

watch(() => props.card.avatar, () => {
  avatarFailed.value = false;
});

const availableDestinations = computed((): KanbanColumnPayload[] => {
  const allowed = props.card.allowed?.destinations;
  const currentKey = props.column.key;

  return (props.allColumns || []).filter((col) => {
    if (col.key === currentKey) {
      return false;
    }
    if (allowed) {
      return allowed.includes(col.key);
    }
    return true;
  });
});

const hasMovementOptions = computed((): boolean => {
  return availableDestinations.value.length > 0 || (props.canReorder && props.card.allowed?.reorder !== false);
});

const hasRowActions = computed((): boolean => {
  return Boolean(props.card.actions && props.card.actions.length > 0);
});

interface CardFieldItem {
  key: string;
  column: TableColumn;
}

const columnKey = (column: TableColumn): string => {
  return column.attribute || column.key || column.name || '';
};

const fallbackColumn = (key: string): TableColumn => ({
  attribute: key,
  label: key.replace(/[_-]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
  type: 'text',
  sortable: false,
  toggleable: false,
  visible: true,
  alignment: 'left',
  meta: {},
});

const cardFields = computed((): CardFieldItem[] => {
  const configured = props.table?.kanban?.cardColumns ?? [];
  const columns = configured.length > 0
    ? configured
    : Object.keys(cardValues.value).map((key) => (
        props.table?.columns.find((column) => columnKey(column) === key) ?? fallbackColumn(key)
      ));

  return columns
    .map((column) => ({ key: columnKey(column), column }))
    .filter(({ key }) => (
      key !== ''
      && key !== titleAttribute.value
      && key !== descriptionAttribute.value
      && key !== avatarAttribute.value
      && cardValues.value[key] !== null
      && cardValues.value[key] !== undefined
      && cardValues.value[key] !== ''
    ));
});

const handleDragStart = (event: DragEvent): void => {
  if (!props.draggable || props.isInFlight) {
    event.preventDefault();
    return;
  }

  wasDragged.value = true;

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(props.card.id));
    event.dataTransfer.setData('application/x-zonvoir-kanban-card', JSON.stringify({
      id: props.card.id,
      sourceColumn: props.column.key,
    }));
  }

  emit('dragstart', event);
};

const handleDragEnd = (event: DragEvent): void => {
  emit('dragend', event);
};

const isInteractiveTarget = (event: Event): boolean => {
  return event.target instanceof Element && Boolean(
    event.target.closest('a, button, input, select, textarea, [role="menuitem"]')
  );
};

const handleClick = (event: MouseEvent): void => {
  if (wasDragged.value) {
    wasDragged.value = false;
    event.preventDefault();
    return;
  }

  if (!isInteractiveTarget(event)) {
    emit('click', event);
  }
};

const handleKeyDown = (event: KeyboardEvent): void => {
  if (clickable.value && !props.isInFlight && (event.key === 'Enter' || event.key === ' ') && !isInteractiveTarget(event)) {
    event.preventDefault();
    emit('click', event);
  }
};

const fieldIcon = (column: TableColumn): string | null => {
  if (column.type === 'date' || column.type === 'date-time') return 'heroicons:calendar-days';
  if (column.type === 'boolean') return 'heroicons:check-circle';
  if (column.type === 'numeric') return 'heroicons:chart-bar';
  return typeof column.meta?.icon === 'string' ? column.meta.icon : null;
};

const handleDisplayColumnInteraction = (
  column: TableColumn | null,
  event: MouseEvent | KeyboardEvent,
  fallbackValue: TableCellValue,
): void => {
  if (!column) return;
  const attribute = columnKey(column);
  emit('column-click', {
    name: props.card._column_editing?.[attribute]?.emit ?? column.editor?.emit ?? 'column-click',
    row: props.card,
    cardId: props.card.id,
    columnId: props.column.key,
    attribute,
    value: cardValues.value[attribute] ?? fallbackValue,
    column,
    event,
  });
};

const handleDisplayColumnUpdated = (
  column: TableColumn | null,
  payload: { value: TableCellValue; previousValue: TableCellValue; image?: ImageConfig | null },
): void => {
  if (column) emit('column-updated', { card: props.card, column, ...payload });
};
</script>

<template>
  <div
    :class="[
      tableConfig.classes.kanbanCard,
      draggable && !isInFlight ? 'cursor-grab active:cursor-grabbing' : '',
      clickable && !draggable ? 'cursor-pointer' : '',
      isDragging ? tableConfig.classes.kanbanCardDragging : '',
      isDropTop ? tableConfig.classes.kanbanCardDropTop : '',
      isDropBottom ? tableConfig.classes.kanbanCardDropBottom : '',
      isInFlight ? 'opacity-60 pointer-events-none' : '',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
    ]"
    :draggable="draggable && !isInFlight"
    :data-card-id="card.id"
    :data-test="`kanban-card-${card.id}`"
    role="article"
    :tabindex="clickable && !isInFlight ? 0 : undefined"
    :aria-label="displayTitle"
    :aria-disabled="isInFlight"
    @dragstart="handleDragStart"
    @dragend="handleDragEnd"
    @dragover="$emit('dragover', $event)"
    @drop="$emit('drop', $event)"
    @click="handleClick"
    @keydown="handleKeyDown"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <CommonIcon
            v-if="draggable && tableConfig.icons.cardDragHandle"
            :icon="tableConfig.icons.cardDragHandle"
            class="h-3.5 w-3.5 flex-shrink-0 text-slate-400 dark:text-slate-500 cursor-grab"
            aria-hidden="true"
          />
          <EditableValue
            v-if="titleColumn"
            :column="titleColumn"
            :row="cardAsRow"
            :table-class="table?.kanban?.table ?? (typeof table?.meta?.table === 'string' ? table.meta.table : null)"
            :table-name="table?.name"
            source="kanban"
            :auto-visit="visitOnEdit"
            inline-input-class="text-sm font-medium leading-5"
            @interaction="(event) => handleDisplayColumnInteraction(titleColumn, event, card.title)"
            @updated="(payload) => handleDisplayColumnUpdated(titleColumn, payload)"
            @error="(message) => emit('edit-error', message)"
          >
            <h4 class="truncate text-sm font-medium leading-5 text-slate-800 dark:text-slate-100">
              {{ displayTitle }}
            </h4>
          </EditableValue>
          <h4 v-else class="truncate text-sm font-medium leading-5 text-slate-800 dark:text-slate-100">
            {{ displayTitle }}
          </h4>
        </div>
      </div>

      <EditableValue
        v-if="card.avatar || avatarColumn"
        :column="avatarColumn ?? fallbackColumn('avatar')"
        :row="cardAsRow"
        :table-class="table?.kanban?.table ?? (typeof table?.meta?.table === 'string' ? table.meta.table : null)"
        :table-name="table?.name"
        source="kanban"
        :auto-visit="visitOnEdit"
        @interaction="(event) => avatarColumn && emit('column-click', {
          name: card._column_editing?.[columnKey(avatarColumn)]?.emit ?? avatarColumn.editor?.emit ?? 'column-click',
          row: card,
          cardId: card.id,
          columnId: column.key,
          attribute: columnKey(avatarColumn),
          value: card.avatar,
          column: avatarColumn,
          event,
        })"
        @updated="(payload) => emit('column-updated', { card, column: avatarColumn ?? fallbackColumn('avatar'), ...payload })"
        @error="(message) => emit('edit-error', message)"
      >
        <div class="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-600">
          <img
            v-if="safeAvatarUrl && !avatarFailed"
            :src="safeAvatarUrl"
            :alt="`${displayTitle} avatar`"
            class="size-full object-cover"
            @error="avatarFailed = true"
          >
          <span v-else aria-hidden="true">{{ avatarInitials }}</span>
        </div>
      </EditableValue>

      <div v-if="hasMovementOptions || hasRowActions" class="flex items-center gap-1 flex-shrink-0" @click.stop @keydown.stop>
        <TableActions
          v-if="hasRowActions"
          :actions="card.actions!"
          :table="table"
          :row="cardAsRow"
          dropdown
          trigger-data-test="card-move-trigger"
          scroll-lock-selector=".zt-kanban-card-list"
        >
          <template #after="{ close }">
            <template v-if="hasMovementOptions">
              <div class="my-1 border-t border-slate-100 dark:border-slate-800"></div>
              <KanbanCardMovementMenu
                :destinations="availableDestinations"
                :can-reorder="canReorder && card.allowed?.reorder !== false"
                @move-to="emit('move-to', $event); close()"
                @move-up="emit('move-up'); close()"
                @move-down="emit('move-down'); close()"
              />
            </template>
          </template>
        </TableActions>

        <CommonDropdown
          v-else-if="hasMovementOptions"
          :aria-label="tableConfig.labels.moveCard ?? 'Move card'"
          scroll-lock-selector=".zt-kanban-card-list"
        >
          <template #trigger="{ toggle }">
            <button
              type="button"
              class="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700/60 dark:hover:text-slate-200 cursor-pointer"
              :aria-label="tableConfig.labels.moveCard ?? 'Move card'"
              :title="tableConfig.labels.moveCard ?? 'Move card'"
              data-test="card-move-trigger"
              @click.stop="toggle"
            >
              <CommonIcon
                :icon="tableConfig.icons.cardActionMenu ?? 'heroicons:ellipsis-vertical'"
                class="h-3.5 w-3.5"
                aria-hidden="true"
              />
            </button>
          </template>

          <template #default="{ close }">
            <KanbanCardMovementMenu
              :destinations="availableDestinations"
              :can-reorder="canReorder && card.allowed?.reorder !== false"
              @move-to="emit('move-to', $event); close()"
              @move-up="emit('move-up'); close()"
              @move-down="emit('move-down'); close()"
            />
          </template>
        </CommonDropdown>
      </div>
    </div>


    <EditableValue
      v-if="descriptionColumn"
      :column="descriptionColumn"
      :row="cardAsRow"
      :table-class="table?.kanban?.table ?? (typeof table?.meta?.table === 'string' ? table.meta.table : null)"
      :table-name="table?.name"
      source="kanban"
      :auto-visit="visitOnEdit"
      @interaction="(event) => handleDisplayColumnInteraction(descriptionColumn, event, card.description)"
      @updated="(payload) => handleDisplayColumnUpdated(descriptionColumn, payload)"
      @error="(message) => emit('edit-error', message)"
    >
      <p
        :class="[
          'mt-0.5 line-clamp-2 text-xs leading-[1.125rem] text-slate-500 dark:text-slate-400',
          card.description ? '' : 'italic opacity-70',
        ]"
      >
        {{ card.description || 'Add description' }}
      </p>
    </EditableValue>
    <p
      v-else-if="card.description"
      class="mt-0.5 line-clamp-2 text-xs leading-[1.125rem] text-slate-500 dark:text-slate-400"
    >
      {{ card.description }}
    </p>

    <slot :card="card" :column="column">
      <div
        v-if="cardFields.length"
        class="mt-2.5"
      >
        <dl class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <div
            v-for="field in cardFields"
            :key="field.key"
            :data-test="`card-meta-${field.key}`"
            class="flex min-w-0 items-center gap-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400"
            :title="field.column.label"
          >
            <dt class="sr-only">{{ field.column.label }}</dt>
            <CommonIcon
              v-if="fieldIcon(field.column)"
              :icon="fieldIcon(field.column)!"
              class="size-3.5 shrink-0"
              aria-hidden="true"
            />
            <dd class="min-w-0 break-words">
              <EditableValue
                :column="field.column"
                :row="cardAsRow"
                :table-class="table?.kanban?.table ?? (typeof table?.meta?.table === 'string' ? table.meta.table : null)"
                :table-name="table?.name"
                source="kanban"
                :auto-visit="visitOnEdit"
                @interaction="(event) => emit('column-click', {
                  name: card._column_editing?.[field.key]?.emit ?? field.column.editor?.emit ?? 'column-click',
                  row: card,
                  cardId: card.id,
                  columnId: column.key,
                  attribute: field.key,
                  value: cardValues[field.key],
                  column: field.column,
                  event,
                })"
                @updated="(payload) => emit('column-updated', { card, column: field.column, ...payload })"
                @error="(message) => emit('edit-error', message)"
                v-slot="{ row: editedRow }"
              >
                <CellValue
                  :column="field.column"
                  :row="editedRow"
                />
              </EditableValue>
            </dd>
          </div>
        </dl>
      </div>
    </slot>
  </div>
</template>
