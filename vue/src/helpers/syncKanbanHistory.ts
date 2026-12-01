import { router } from '@inertiajs/vue3';
import { toRaw } from 'vue';
import type { KanbanColumnPayload, KanbanPayload, TableDefinition } from '../types/table';

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isSameKanban = (candidate: UnknownRecord, source: KanbanPayload): boolean =>
  Array.isArray(candidate.columns)
  && isRecord(candidate.capabilities)
  && candidate.table === source.table
  && (candidate.name ?? null) === (source.name ?? null)
  && candidate.groupBy === source.groupBy;

const replaceKanban = (
  value: unknown,
  sourceKanban: KanbanPayload,
  sourceTable: TableDefinition | undefined,
  columns: KanbanColumnPayload[],
  replaced: { value: boolean },
): unknown => {
  if (replaced.value || value === null || typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((item) => {
      const replacement = replaceKanban(item, sourceKanban, sourceTable, columns, replaced);
      changed ||= replacement !== item;
      return replacement;
    });
    return changed ? next : value;
  }

  const record = value as UnknownRecord;
  const rawRecord = toRaw(record);
  const rawSourceKanban = toRaw(sourceKanban);
  const rawSourceTable = sourceTable ? toRaw(sourceTable) : null;
  const nestedKanban = isRecord(record.kanban) ? record.kanban : null;

  if (nestedKanban && (
    (rawSourceTable !== null && (rawRecord as object) === (rawSourceTable as object))
    || (toRaw(nestedKanban) as object) === (rawSourceKanban as object)
    || isSameKanban(nestedKanban, sourceKanban)
  )) {
    replaced.value = true;
    return { ...record, kanban: { ...nestedKanban, columns } };
  }

  if ((rawRecord as object) === (rawSourceKanban as object) || isSameKanban(record, sourceKanban)) {
    replaced.value = true;
    return { ...record, columns };
  }

  for (const [key, item] of Object.entries(record)) {
    const replacement = replaceKanban(item, sourceKanban, sourceTable, columns, replaced);
    if (replacement !== item) return { ...record, [key]: replacement };
  }

  return value;
};

export const syncKanbanHistory = (
  kanban: KanbanPayload,
  table: TableDefinition | undefined,
  columns: KanbanColumnPayload[],
): Promise<void> => {
  if (typeof window === 'undefined' || typeof router?.replace !== 'function') return Promise.resolve();

  return new Promise((resolve) => {
    router.replace({
      preserveState: true,
      preserveScroll: true,
      props: (currentProps) => replaceKanban(
        currentProps,
        kanban,
        table,
        columns,
        { value: false },
      ) as typeof currentProps,
      onFinish: () => resolve(),
    });
  });
};
