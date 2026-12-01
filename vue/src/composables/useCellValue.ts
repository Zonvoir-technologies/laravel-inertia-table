import { computed, unref, type ComputedRef, type MaybeRef } from 'vue';
import type { TableCellValue, TableColumn, TableMetaValue, TableRow } from '../types/table';

export type MaybeGetter<T> = T | (() => T) | MaybeRef<T>;

function resolve<T>(val: MaybeGetter<T>): T {
  if (typeof val === 'function') {
    return (val as () => T)();
  }
  return unref(val) as T;
}

export function useRawValue(
  column: MaybeGetter<TableColumn>,
  row: MaybeGetter<TableRow>
): ComputedRef<TableCellValue> {
  return computed((): TableCellValue => {
    const c = resolve(column);
    const r = resolve(row);
    if (!c || !r) return (c?.defaultValue ?? null) as TableCellValue;
    const attr = c.attribute || c.key || c.name || '';
    return (r[attr] ?? c.defaultValue) as TableCellValue;
  });
}

export function useDisplayValue(
  column: MaybeGetter<TableColumn>,
  row: MaybeGetter<TableRow>
): ComputedRef<string> {
  const rawValue: ComputedRef<TableCellValue> = useRawValue(column, row);

  return computed((): string => {
    const value: TableCellValue = rawValue.value;

    if (value === null || value === undefined || value === '') {
      return '-';
    }

    return String(value);
  });
}

export function resolveMeta(map: TableMetaValue, value: string): string | undefined {
  if (!map || typeof map !== 'object' || Array.isArray(map) || map instanceof Date) {
    return undefined;
  }

  const result = map[value.toLowerCase()] ?? map[value];

  return typeof result === 'string' ? result : undefined;
}