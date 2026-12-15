<script setup lang="ts">
import { router } from '@inertiajs/vue3';
import { computed, nextTick, ref } from 'vue';
import type { ColumnEditor, ColumnEditorOption, ImageConfig, TableCellValue, TableColumn, TableRow } from '../types/table';
import { jsonRequestHeaders } from '../helpers/requestHeaders';
import { safeImageUrl, sameOriginUrl } from '../helpers/safeUrl';
import CommonDatepicker from './Common/CommonDatepicker.vue';
import CommonDropdown from './Common/CommonDropdown.vue';

export type EditableValueUpdatedPayload = {
  value: TableCellValue;
  previousValue: TableCellValue;
  image?: ImageConfig | null;
};

const props = withDefaults(defineProps<{
  column: TableColumn;
  row: TableRow;
  tableClass?: string | null;
  tableName?: string | null;
  source?: 'table' | 'kanban';
  inlineInputClass?: string;
  autoVisit?: boolean;
}>(), {
  autoVisit: true,
});

const emit = defineEmits<{
  interaction: [event: MouseEvent | KeyboardEvent];
  updated: [payload: EditableValueUpdatedPayload];
  error: [message: string];
}>();

const saving = ref(false);
const draft = ref<string | number>('');
const dateDraft = ref<string | number>();
const search = ref('');
const input = ref<HTMLInputElement | HTMLTextAreaElement | null>(null);
const editingInline = ref(false);
const errorMessage = ref<string | null>(null);

const columnAttr = computed((): string => props.column.attribute || props.column.key || props.column.name || '');

const editor = computed((): ColumnEditor | null =>
  props.row._column_editing?.[columnAttr.value] ?? props.column.editor ?? null
);
const value = computed((): TableCellValue => props.row[columnAttr.value] as TableCellValue);
const displayRow = computed((): TableRow => ({ ...props.row, [columnAttr.value]: value.value }));
const interactive = computed((): boolean => Boolean(editor.value?.emit || (editor.value?.enabled && editor.value?.authorized !== false)));
const persists = computed((): boolean => Boolean(editor.value?.persisted && editor.value?.endpoint));
const usesInlineInput = computed((): boolean =>
  ['text', 'number', 'image-url'].includes(editor.value?.type ?? '')
);
const inlineInputSize = computed((): number => Math.max(String(draft.value).length, 1));
const options = computed((): ColumnEditorOption[] => {
  const configured = editor.value?.options ?? [];
  if (Array.isArray(configured)) {
    return configured.map((option) => {
      if (typeof option === 'object' && option !== null && 'value' in option) return option as ColumnEditorOption;
      return { value: option, label: String(option) } as ColumnEditorOption;
    });
  }
  return Object.entries(configured).map(([optionValue, label]) => ({ value: optionValue, label: String(label) }));
});
const filteredOptions = computed((): ColumnEditorOption[] => {
  const query = search.value.trim().toLocaleLowerCase();
  return query === '' ? options.value : options.value.filter((option) => option.label.toLocaleLowerCase().includes(query));
});

const valuesMatch = (left: TableCellValue, right: TableCellValue): boolean =>
  left === right || (left !== null && left !== undefined && right !== null && right !== undefined && String(left) === String(right));

const dropdownWidth = computed((): number => {
  if (typeof editor.value?.width === 'number' && editor.value.width > 0) {
    return editor.value.width;
  }

  if (editor.value?.type === 'select') {
    const hasSearch = options.value.length > 5;
    const maxOptionLength = options.value.reduce(
      (max, opt) => Math.max(max, String(opt.label ?? opt.value ?? '').length),
      0
    );

    if (!hasSearch) {
      if (maxOptionLength <= 8) return 130;
      if (maxOptionLength <= 14) return 150;
      if (maxOptionLength <= 22) return 180;
      return 220;
    }

    if (maxOptionLength <= 16) return 180;
    if (maxOptionLength <= 26) return 210;
    return 250;
  }

  if (editor.value?.type === 'number') {
    return 150;
  }

  if (editor.value?.type === 'textarea') {
    return 260;
  }

  return 200;
});

const draftValueFor = (currentValue: TableCellValue): string | number => {
  if (currentValue === null || currentValue === undefined) return '';
  if (typeof currentValue === 'string') {
    if (editor.value?.type === 'date') return /^(\d{4}-\d{2}-\d{2})/.exec(currentValue)?.[1] ?? currentValue;
    if (editor.value?.type === 'datetime-local') {
      const dateTime = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(currentValue);
      return dateTime ? `${dateTime[1]}T${dateTime[2]}` : currentValue;
    }
  }
  return typeof currentValue === 'string' || typeof currentValue === 'number' ? currentValue : String(currentValue);
};

const prepareDraft = async (): Promise<void> => {
  errorMessage.value = null;
  draft.value = draftValueFor(value.value);
  search.value = '';
  await nextTick();
  input.value?.focus();
};

const messageFromInertiaErrors = (errors: Record<string, string | string[]>): string => {
  const validation = errors.value ?? Object.values(errors)[0];

  return Array.isArray(validation)
    ? String(validation[0] ?? 'Unable to update this value.')
    : typeof validation === 'string' ? validation : 'Unable to update this value.';
};

const saveWithInertia = (
  endpoint: string,
  data: Record<string, TableCellValue>,
): Promise<boolean> => new Promise((resolve) => {
  let settled = false;

  const finish = (result: boolean): void => {
    if (settled) return;
    settled = true;
    resolve(result);
  };

  router.visit(endpoint, {
    method: 'post',
    data,
    preserveScroll: true,
    preserveState: false,
    onSuccess: (): void => finish(true),
    onError: (errors: Record<string, string | string[]>): void => {
      errorMessage.value = messageFromInertiaErrors(errors);
      emit('error', errorMessage.value);
      finish(false);
    },
    onCancel: (): void => finish(false),
    onFinish: (): void => {
      if (settled) return;
      errorMessage.value = 'Unable to update this value.';
      emit('error', errorMessage.value);
      finish(false);
    },
  });
});

const saveWithFetch = async (
  endpoint: string,
  data: Record<string, TableCellValue>,
): Promise<boolean> => {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: jsonRequestHeaders(),
    credentials: 'same-origin',
    body: JSON.stringify(data),
  });

  if (response.ok) return true;

  const responseData = await response.json().catch(() => null);
  errorMessage.value = responseData?.errors
    ? messageFromInertiaErrors(responseData.errors)
    : responseData?.message ?? `Unable to update this value (status ${response.status}).`;
  emit('error', errorMessage.value ?? 'Unable to update this value.');
  return false;
};

const save = async (nextValue: TableCellValue = draft.value): Promise<boolean> => {
  const current = editor.value;
  const recordId = props.row._edit_key ?? props.row._primary_key ?? props.row.id;
  if (!current?.endpoint || !props.tableClass || recordId === null || recordId === undefined) {
    emit('error', 'This editable field is missing its update configuration.');
    return false;
  }

  const endpoint = sameOriginUrl(current.endpoint);
  if (!endpoint) {
    emit('error', 'The update endpoint must use the same origin.');
    return false;
  }

  if (current.type === 'image-url' && nextValue && !safeImageUrl(String(nextValue))) {
    emit('error', 'Image URLs must use a supported and safe URL scheme.');
    return false;
  }

  errorMessage.value = null;
  saving.value = true;
  const previousValue = value.value;
  try {
    const data: Record<string, TableCellValue> = {
      table: props.tableClass,
      name: props.tableName || null,
      id: recordId,
      column: columnAttr.value,
      source: props.source ?? 'table',
      value: nextValue,
    };

    const saved = !props.autoVisit
      ? await saveWithFetch(endpoint, data)
      : await saveWithInertia(endpoint, data);

    if (saved && !props.autoVisit) {
      emit('updated', { value: nextValue, previousValue });
    }
    return saved;
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Unable to update this value.';
    emit('error', errorMessage.value);
    return false;
  } finally {
    saving.value = false;
  }
};

const handleDirect = async (event: MouseEvent | KeyboardEvent): Promise<void> => {
  event.stopPropagation();
  if (!interactive.value || saving.value) return;
  if (editor.value?.emit || !persists.value) {
    emit('interaction', event);
    return;
  }
  if (editor.value?.type === 'boolean') await save(!Boolean(value.value));
};

const openDropdown = async (toggle: () => void, event: MouseEvent): Promise<void> => {
  event.stopPropagation();
  if (saving.value) return;
  await prepareDraft();
  toggle();
  await nextTick();
  input.value?.focus();
};

const startInlineEdit = async (event: MouseEvent): Promise<void> => {
  event.stopPropagation();
  if (saving.value) return;
  editingInline.value = true;
  await prepareDraft();
  const inlineInput = input.value;
  if (inlineInput instanceof HTMLInputElement && inlineInput.type !== 'number') {
    const caretPosition = inlineInput.value.length;
    inlineInput.setSelectionRange(caretPosition, caretPosition);
  }
};

const cancelInlineEdit = (): void => {
  errorMessage.value = null;
  draft.value = draftValueFor(value.value);
  editingInline.value = false;
};

const commitInlineEdit = async (): Promise<void> => {
  if (saving.value) return;
  if (valuesMatch(draft.value, value.value)) {
    editingInline.value = false;
    return;
  }

  if (await save(draft.value)) {
    editingInline.value = false;
  }
};

const handleInlineKeydown = (event: KeyboardEvent): void => {
  event.stopPropagation();
  if (event.key === 'Escape') {
    event.preventDefault();
    cancelInlineEdit();
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    void commitInlineEdit();
  }
};

const saveAndClose = async (close: () => void, nextValue: TableCellValue = draft.value): Promise<void> => {
  if (await save(nextValue)) close();
};

const selectOption = async (close: () => void, nextValue: TableCellValue): Promise<void> => {
  if (valuesMatch(nextValue, value.value)) {
    close();
    return;
  }

  await saveAndClose(close, nextValue);
};

const saveDate = async (nextValue: string | Event): Promise<void> => {
  const resolvedValue = nextValue instanceof Event
    ? (nextValue.target as HTMLInputElement | null)?.value ?? ''
    : nextValue;
  dateDraft.value = resolvedValue;
  if (!valuesMatch(draftValueFor(resolvedValue), draftValueFor(value.value))) {
    if (!await save(resolvedValue)) return;
  }
  dateDraft.value = undefined;
};

const stopEditorEvent = (event: Event): void => {
  if (interactive.value) event.stopPropagation();
};

const handleInputKeydown = (event: KeyboardEvent, close: () => void): void => {
  event.stopPropagation();
  if (event.key === 'Escape') {
    event.preventDefault();
    errorMessage.value = null;
    close();
    return;
  }
  if (event.key === 'Enter' && (editor.value?.type !== 'textarea' || event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    void saveAndClose(close);
  }
};

const clearError = (): void => {
  errorMessage.value = null;
};

</script>

<template>
  <span class="inline-flex min-w-0 items-center" @pointerdown="stopEditorEvent" @click="stopEditorEvent" @keydown="stopEditorEvent">
    <button
      v-if="interactive && (editor?.emit || !persists || editor?.type === 'boolean')"
      type="button"
      class="inline-flex min-w-0 items-center text-left cursor-pointer disabled:cursor-wait disabled:opacity-60"
      :disabled="saving"
      :aria-label="`Edit ${column.label}`"
      :data-test="`editable-${columnAttr}`"
      @click="handleDirect"
      @keydown.enter.prevent="handleDirect"
      @keydown.space.prevent="handleDirect"
    >
      <slot :row="displayRow" :value="value" />
    </button>

    <template v-else-if="interactive && (editor?.type === 'date' || editor?.type === 'datetime-local')">
      <CommonDatepicker
        :model-value="String(dateDraft ?? draftValueFor(value))"
        :enable-time="editor.type === 'datetime-local'"
        :disabled="saving"
        :clearable="false"
        :scroll-lock-selector="source === 'kanban' ? '.zt-kanban-card-list' : undefined"
        @update:model-value="dateDraft = $event"
        @change="saveDate"
      >
        <template #trigger="{ toggle }">
          <button
            type="button"
            class="inline-flex min-w-0 items-center text-left cursor-pointer disabled:cursor-wait disabled:opacity-60"
            :disabled="saving"
            :aria-label="`Edit ${column.label}`"
            :data-test="`editable-${columnAttr}`"
            @click.stop="prepareDraft().then(toggle)"
          >
            <slot :row="displayRow" :value="value" />
          </button>
        </template>
      </CommonDatepicker>
    </template>

    <template v-else-if="interactive && usesInlineInput">
      <button
        v-if="!editingInline"
        type="button"
        class="inline-flex min-w-0 items-center text-left cursor-text disabled:cursor-wait disabled:opacity-60"
        :disabled="saving"
        :aria-label="`Edit ${column.label}`"
        :data-test="`editable-${columnAttr}`"
        @click="startInlineEdit"
      >
        <slot :row="displayRow" :value="value" />
      </button>
      <span v-else :class="['flex min-w-0 flex-1 flex-col', inlineInputClass]">
        <input
          ref="input"
          v-model="draft"
          :type="editor?.type === 'number' ? 'number' : editor?.type === 'image-url' ? 'url' : 'text'"
          class="w-auto max-w-full min-w-[1ch] appearance-none border-0 bg-transparent p-0 text-current [field-sizing:content] [font:inherit] [letter-spacing:inherit] [line-height:inherit] [text-align:inherit] outline-none disabled:cursor-wait disabled:opacity-60"
          :class="{ 'rounded-sm ring-1 ring-red-500': errorMessage }"
          :size="inlineInputSize"
          :disabled="saving"
          :aria-label="`Edit ${column.label}`"
          :aria-invalid="errorMessage ? 'true' : undefined"
          data-test="editable-input"
          @input="clearError"
          @blur="commitInlineEdit"
          @keydown="handleInlineKeydown"
        >
      </span>
    </template>

    <CommonDropdown
      v-else-if="interactive"
      align="start"
      :width="dropdownWidth"
      :aria-label="`Edit ${column.label}`"
      :scroll-lock-selector="source === 'kanban' ? '.zt-kanban-card-list' : undefined"
    >
      <template #trigger="{ toggle }">
        <button
          type="button"
          class="inline-flex min-w-0 items-center text-left cursor-pointer disabled:cursor-wait disabled:opacity-60"
          :disabled="saving"
          :aria-label="`Edit ${column.label}`"
          :data-test="`editable-${columnAttr}`"
          @click="openDropdown(toggle, $event)"
        >
          <slot :row="displayRow" :value="value" />
        </button>
      </template>

      <template #default="{ close }">
        <div v-if="editor?.type === 'select'" class="p-1.5" data-test="editable-select-popover">
          <input
            v-if="options.length > 5"
            v-model="search"
            type="search"
            class="mb-1.5 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[var(--zt-primary,#64748b)] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            placeholder="Search..."
            :aria-label="`Search ${column.label}`"
            data-test="editable-option-search"
          >
          <div class="max-h-64 space-y-0.5 overflow-y-auto">
            <button
              v-for="option in filteredOptions"
              :key="String(option.value)"
              type="button"
              role="menuitemradio"
              class="flex min-h-8 w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--zt-primary,#64748b)] focus-visible:ring-inset disabled:cursor-wait disabled:opacity-60"
              :class="valuesMatch(option.value, value) ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-slate-800 dark:text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'"
              :aria-checked="valuesMatch(option.value, value)"
              :disabled="saving"
              :data-test="`editable-option-${option.value}`"
              @click="selectOption(close, option.value)"
            >
              <span class="truncate">{{ option.label }}</span>
              <span v-if="valuesMatch(option.value, value)" class="ml-2 flex shrink-0 items-center text-slate-900 dark:text-white" aria-hidden="true">
                <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clip-rule="evenodd"
                  />
                </svg>
              </span>
              <span v-if="valuesMatch(option.value, value)" class="sr-only">(selected)</span>
            </button>
            <div v-if="filteredOptions.length === 0" class="px-2.5 py-3 text-xs text-slate-400">No options found.</div>
          </div>
        </div>

        <div v-else class="space-y-2 p-3" data-test="editable-input-popover">
          <textarea
            v-if="editor?.type === 'textarea'"
            ref="input"
            v-model="draft"
            class="min-h-24 w-full resize-y rounded-md border bg-white px-2.5 py-2 text-xs text-slate-800 outline-none dark:bg-slate-800 dark:text-slate-100"
            :class="errorMessage ? 'border-red-500 focus:border-red-500 dark:border-red-500' : 'border-slate-200 focus:border-[var(--zt-primary,#64748b)] dark:border-slate-700'"
            :disabled="saving"
            :aria-invalid="errorMessage ? 'true' : undefined"
            data-test="editable-textarea"
            @input="clearError"
            @keydown="handleInputKeydown($event, close)"
          />
          <input
            v-else
            ref="input"
            v-model="draft"
            :type="editor?.type === 'number' ? 'number' : editor?.type === 'image-url' ? 'url' : 'text'"
            class="w-full rounded-md border bg-white px-2.5 py-2 text-xs text-slate-800 outline-none dark:bg-slate-800 dark:text-slate-100"
            :class="errorMessage ? 'border-red-500 focus:border-red-500 dark:border-red-500' : 'border-slate-200 focus:border-[var(--zt-primary,#64748b)] dark:border-slate-700'"
            :disabled="saving"
            :aria-invalid="errorMessage ? 'true' : undefined"
            data-test="editable-input"
            @input="clearError"
            @keydown="handleInputKeydown($event, close)"
          >
          <div class="flex justify-end">
            <button
              type="button"
              class="rounded-md bg-[var(--zt-primary,#0f172a)] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
              :disabled="saving"
              data-test="editable-save"
              @click="saveAndClose(close)"
            >
              {{ saving ? 'Saving…' : 'Save' }}
            </button>
          </div>
        </div>
      </template>
    </CommonDropdown>

    <slot v-else :row="displayRow" :value="value" />
  </span>
</template>
