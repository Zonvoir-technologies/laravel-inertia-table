import { router } from '@inertiajs/vue3';
import { computed, ref, unref, watch, type MaybeRef, type Ref } from 'vue';
import type {
  KanbanCardPayload,
  KanbanColumnPagination,
  KanbanColumnPayload,
  KanbanPayload,
  ImageConfig,
  TableCellValue,
  TableColumn,
  TableDefinition
} from '../types/table';

export interface UseKanbanOptions {
  table?: TableDefinition;
  useInertia?: MaybeRef<boolean>;
  preferenceEndpoint?: string;
  onCardMoved?: (payload: { cardId: string | number; fromColumn: string; toColumn: string; card?: KanbanCardPayload }) => void;
  onCardReordered?: (payload: { column: string; ids: Array<string | number> }) => void;
  onColumnsReordered?: (columnKeys: string[]) => void;
  onStateCommitted?: (columns: KanbanColumnPayload[]) => void | Promise<void>;
  onLoadMore?: (payload: { column: string; page: number }) => void;
  onError?: (error: string) => void;
}

const xsrfToken = (): string | null => {
  if (typeof document === 'undefined') {
    return null;
  }

  const cookie = document.cookie
    .split('; ')
    .find((item: string): boolean => item.startsWith('XSRF-TOKEN='));

  if (!cookie) {
    return null;
  }

  try {
    return decodeURIComponent(cookie.slice('XSRF-TOKEN='.length));
  } catch {
    return null;
  }
};

const defaultHeaders = (): Record<string, string> => {
  const token = xsrfToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  if (token) {
    headers['X-XSRF-TOKEN'] = token;
  }

  return headers;
};

export function useKanban(
  kanbanSource: MaybeRef<KanbanPayload | undefined>,
  options: UseKanbanOptions = {}
) {
  const currentKanban = computed((): KanbanPayload | undefined => {
    return unref(kanbanSource);
  });

  const columns: Ref<KanbanColumnPayload[]> = ref<KanbanColumnPayload[]>([]);
  const committedColumns: Ref<KanbanColumnPayload[]> = ref<KanbanColumnPayload[]>([]);
  const inFlightCardIds = ref<Set<string | number>>(new Set());
  const inFlightColumnKeys = ref<Set<string>>(new Set());
  const errorMessage = ref<string | null>(null);
  const statusMessage = ref<string | null>(null);

  const canMove = computed((): boolean => Boolean(currentKanban.value?.capabilities?.move));
  const canReorderCards = computed((): boolean => Boolean(currentKanban.value?.capabilities?.reorderCards));
  const canReorderColumns = computed((): boolean => Boolean(currentKanban.value?.capabilities?.reorderColumns));

  const cloneColumn = (column: KanbanColumnPayload): KanbanColumnPayload => ({
    ...column,
    meta: { ...(column.meta ?? {}) },
    cards: column.cards.map((card) => ({
      ...card,
      values: card.values ? { ...card.values } : undefined,
      allowed: card.allowed ? { ...card.allowed, destinations: [...(card.allowed.destinations ?? [])] } : undefined,
      actions: card.actions ? [...card.actions] : undefined,
    })),
    pagination: { ...column.pagination },
  });

  const cloneColumns = (source: KanbanColumnPayload[]): KanbanColumnPayload[] => source.map(cloneColumn);

  const mergeColumnsFromPayload = (
    payload: KanbanPayload,
    existingColumns: KanbanColumnPayload[],
  ): KanbanColumnPayload[] => {
    const existingMap = new Map(existingColumns.map((column) => [column.key, column]));

    return payload.columns.map((newColumn) => {
      const existing = existingMap.get(newColumn.key);
      const isIncremental = existing && newColumn.pagination.page > 1;

      if (isIncremental) {
        const existingCardIds = new Set(existing.cards.map((card) => card.id));
        return {
          ...newColumn,
          cards: [
            ...existing.cards,
            ...newColumn.cards.filter((card) => !existingCardIds.has(card.id)),
          ],
          metric: newColumn.metric,
          pagination: { ...newColumn.pagination },
        };
      }

      return cloneColumn(newColumn);
    });
  };

  const syncColumnsFromPayload = (payload: KanbanPayload | undefined) => {
    if (!payload?.columns) {
      columns.value = [];
      committedColumns.value = [];
      return;
    }

    columns.value = mergeColumnsFromPayload(payload, columns.value);
    committedColumns.value = mergeColumnsFromPayload(payload, committedColumns.value);
  };

  watch(
    currentKanban,
    (payload) => {
      syncColumnsFromPayload(payload);
    },
    { immediate: true, deep: true }
  );

  const findColumn = (key: string): KanbanColumnPayload | undefined =>
    columns.value.find((c) => c.key === key);

  const findCardIn = (
    sourceColumns: KanbanColumnPayload[],
    cardId: string | number,
  ): { card: KanbanCardPayload; column: KanbanColumnPayload; index: number } | null => {
    for (const column of sourceColumns) {
      const index = column.cards.findIndex((c) => String(c.id) === String(cardId));
      if (index !== -1) {
        return { card: column.cards[index], column, index };
      }
    }
    return null;
  };

  const findCard = (cardId: string | number): { card: KanbanCardPayload; column: KanbanColumnPayload; index: number } | null =>
    findCardIn(columns.value, cardId);

  const commitState = async (): Promise<void> => {
    try {
      await options.onStateCommitted?.(cloneColumns(committedColumns.value));
    } catch {
      // History synchronization must never roll back a mutation already accepted by the server.
    }
  };

  const isValidDestination = (card: KanbanCardPayload, targetColumnKey: string): boolean => {
    if (!canMove.value) {
      return false;
    }

    const source = findCard(card.id)?.column.key;
    if (source === targetColumnKey) {
      return false;
    }

    const targetCol = findColumn(targetColumnKey);
    if (!targetCol) {
      return false;
    }

    if (card.allowed?.destinations) {
      return card.allowed.destinations.includes(targetColumnKey);
    }

    return true;
  };

  const updateCardIn = (
    sourceColumns: KanbanColumnPayload[],
    cardId: string | number,
    column: TableColumn,
    value: TableCellValue,
    image?: ImageConfig | null,
  ): KanbanCardPayload | null => {
    const cardInfo = findCardIn(sourceColumns, cardId);
    if (!cardInfo) return null;

    const { card, column: sourceColumn, index } = cardInfo;
    const attribute = column.attribute || column.key || column.name || '';

    const updatedCard: KanbanCardPayload = {
      ...card,
      values: { ...(card.values ?? {}), [attribute]: value },
    };

    const displayAttributes = currentKanban.value?.displayAttributes;
    const titleColumnAttr = currentKanban.value?.titleColumn?.attribute || currentKanban.value?.titleColumn?.key || currentKanban.value?.titleColumn?.name;
    const descColumnAttr = currentKanban.value?.descriptionColumn?.attribute || currentKanban.value?.descriptionColumn?.key || currentKanban.value?.descriptionColumn?.name;
    const titleAttr = displayAttributes?.title ?? (typeof currentKanban.value?.title === 'string' ? currentKanban.value.title : titleColumnAttr);
    const descAttr = displayAttributes?.description ?? (typeof currentKanban.value?.description === 'string' ? currentKanban.value.description : descColumnAttr);
    const avatarAttr = displayAttributes?.avatar ?? (typeof currentKanban.value?.avatar === 'string' ? currentKanban.value.avatar : undefined);
    const avatarColumnAttr = currentKanban.value?.avatarColumn?.attribute || currentKanban.value?.avatarColumn?.key || currentKanban.value?.avatarColumn?.name;

    if (attribute === titleAttr || attribute === titleColumnAttr) updatedCard.title = value == null ? null : String(value);
    if (attribute === descAttr || attribute === descColumnAttr) updatedCard.description = value == null ? null : String(value);
    if (attribute === avatarAttr || (attribute === avatarColumnAttr && image === undefined)) updatedCard.avatar = value == null ? null : String(value);
    if (attribute === avatarColumnAttr && image !== undefined) {
      updatedCard.avatar = image?.url ?? null;
      const images = { ...(updatedCard._column_images ?? {}) };
      if (image) images[attribute] = image;
      else delete images[attribute];
      updatedCard._column_images = images;
    }

    if (attribute === currentKanban.value?.groupBy) {
      updatedCard.group = value as KanbanCardPayload['group'];
      const destination = sourceColumns.find(
        (item) => String(item.value) === String(value) || String(item.key) === String(value)
      );

      if (destination && destination !== sourceColumn) {
        sourceColumn.cards.splice(index, 1);
        destination.cards.unshift(updatedCard);
        return updatedCard;
      }
    }

    sourceColumn.cards.splice(index, 1, updatedCard);
    return updatedCard;
  };

  const updateCard = (
    cardId: string | number,
    column: TableColumn,
    value: TableCellValue,
    image?: ImageConfig | null,
  ): KanbanCardPayload | null => {
    const updatedCard = updateCardIn(columns.value, cardId, column, value, image);
    if (!updatedCard) return null;

    updateCardIn(committedColumns.value, cardId, column, value, image);
    void commitState();

    return updatedCard;
  };

  const moveCard = async (
    cardId: string | number,
    destinationColumnKey: string,
    targetIndex?: number
  ): Promise<{ success: boolean; card?: KanbanCardPayload; error?: string }> => {
    if (inFlightCardIds.value.has(cardId)) {
      return { success: false, error: 'Card mutation already in flight' };
    }

    const cardInfo = findCard(cardId);
    if (!cardInfo) {
      return { success: false, error: 'Card not found' };
    }

    const { card, column: sourceCol, index: sourceIndex } = cardInfo;

    if (!isValidDestination(card, destinationColumnKey)) {
      return { success: false, error: 'Invalid destination column' };
    }

    const destCol = findColumn(destinationColumnKey);
    if (!destCol) {
      return { success: false, error: 'Destination column not found' };
    }

    // Snapshot for rollback
    const snapshotSourceCards = [...sourceCol.cards];
    const snapshotDestCards = [...destCol.cards];

    inFlightCardIds.value.add(cardId);
    errorMessage.value = null;

    // Optimistic update
    sourceCol.cards.splice(sourceIndex, 1);

    const movedCard: KanbanCardPayload = {
      ...card,
      group: destCol.value,
    };

    if (typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= destCol.cards.length) {
      destCol.cards.splice(targetIndex, 0, movedCard);
    } else {
      destCol.cards.push(movedCard);
    }
    statusMessage.value = `Moving card "${card.title || cardId}" to ${destCol.label}...`;

    const endpoint = currentKanban.value?.endpoints?.move ?? '/zonvoir-table/kanban/move';
    const payload = {
      table: currentKanban.value?.table ?? options.table?.meta?.table ?? '',
      name: currentKanban.value?.name ?? options.table?.name ?? null,
      id: cardId,
      destination: destinationColumnKey,
    };

    try {
      const usesInertia = Boolean(unref(options.useInertia));
      const data = usesInertia
        ? await new Promise<Record<string, unknown>>((resolve, reject) => {
            let settled = false;
            const finish = (callback: () => void): void => {
              if (settled) return;
              settled = true;
              callback();
            };

            router.visit(endpoint, {
              method: 'post',
              data: payload,
              preserveScroll: true,
              preserveState: false,
              onSuccess: (): void => finish(() => resolve({ ok: true })),
              onError: (errors: Record<string, string | string[]>): void => {
                const firstError = Object.values(errors)[0];
                const message = Array.isArray(firstError) ? firstError[0] : firstError;
                finish(() => reject(new Error(message || 'Failed to move card')));
              },
              onCancel: (): void => finish(() => reject(new Error('Card movement was cancelled'))),
              onFinish: (): void => finish(() => reject(new Error('Failed to move card'))),
            });
          })
        : await (async (): Promise<Record<string, unknown>> => {
            const response = await fetch(endpoint, {
              method: 'POST',
              headers: defaultHeaders(),
              credentials: 'same-origin',
              body: JSON.stringify(payload),
            });

            if (!response.ok) {
              const errorData = await response.json().catch(() => null);
              const message = errorData?.message ?? `Failed to move card (status ${response.status})`;
              throw new Error(message);
            }

            return response.json().catch(() => ({ ok: true }));
          })();
      if (data?.card) {
        // Update card with server response data
        Object.assign(movedCard, data.card as KanbanCardPayload);
      }

      if (!usesInertia) {
        const committedCardInfo = findCardIn(committedColumns.value, cardId);
        const committedDestination = committedColumns.value.find((column) => column.key === destinationColumnKey);
        if (committedCardInfo && committedDestination) {
          committedCardInfo.column.cards.splice(committedCardInfo.index, 1);
          const committedCard = {
            ...committedCardInfo.card,
            ...(data?.card as Partial<KanbanCardPayload> ?? {}),
            group: committedDestination.value,
          };
          if (typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= committedDestination.cards.length) {
            committedDestination.cards.splice(targetIndex, 0, committedCard);
          } else {
            committedDestination.cards.push(committedCard);
          }
        }
        await commitState();
      }

      statusMessage.value = `Card "${card.title || cardId}" moved to ${destCol.label}`;
      options.onCardMoved?.({
        cardId,
        fromColumn: sourceCol.key,
        toColumn: destinationColumnKey,
        card: movedCard,
      });

      return { success: true, card: movedCard };
    } catch (err: unknown) {
      // Rollback
      sourceCol.cards = snapshotSourceCards;
      destCol.cards = snapshotDestCards;

      const message = err instanceof Error ? err.message : 'Failed to move card';
      errorMessage.value = message;
      statusMessage.value = `Failed to move card: ${message}`;
      options.onError?.(message);

      return { success: false, error: message };
    } finally {
      inFlightCardIds.value.delete(cardId);
    }
  };

  const reorderCards = async (
    columnKey: string,
    newCardIds: Array<string | number>
  ): Promise<{ success: boolean; error?: string }> => {
    if (!canReorderCards.value) {
      return { success: false, error: 'Card reordering is disabled' };
    }

    const column = findColumn(columnKey);
    if (!column) {
      return { success: false, error: 'Column not found' };
    }

    if (inFlightColumnKeys.value.has(columnKey)) {
      return { success: false, error: 'Reordering already in progress' };
    }

    // Verify ordering actually changed
    const currentIds = column.cards.map((c) => c.id);
    if (JSON.stringify(currentIds) === JSON.stringify(newCardIds)) {
      return { success: true };
    }

    const snapshotCards = [...column.cards];
    inFlightColumnKeys.value.add(columnKey);
    errorMessage.value = null;

    // Optimistic update
    const cardMap = new Map(column.cards.map((c) => [String(c.id), c]));
    const reordered: KanbanCardPayload[] = [];

    for (const id of newCardIds) {
      const card = cardMap.get(String(id));
      if (card) {
        reordered.push(card);
        cardMap.delete(String(id));
      }
    }

    // Append any cards not mentioned in newCardIds
    for (const remaining of cardMap.values()) {
      reordered.push(remaining);
    }

    column.cards = reordered;
    statusMessage.value = `Reordering cards in ${column.label}...`;

    const endpoint = currentKanban.value?.endpoints?.reorder ?? '/zonvoir-table/kanban/reorder';
    const payload = {
      table: currentKanban.value?.table ?? options.table?.meta?.table ?? '',
      name: currentKanban.value?.name ?? options.table?.name ?? null,
      column: columnKey,
      ids: newCardIds,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: defaultHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const message = errorData?.message ?? `Failed to reorder cards (status ${response.status})`;
        throw new Error(message);
      }

      const committedColumn = committedColumns.value.find((item) => item.key === columnKey);
      if (committedColumn) {
        const committedCardMap = new Map(committedColumn.cards.map((card) => [String(card.id), card]));
        committedColumn.cards = [
          ...newCardIds.flatMap((id) => {
            const committedCard = committedCardMap.get(String(id));
            if (!committedCard) return [];
            committedCardMap.delete(String(id));
            return [committedCard];
          }),
          ...committedCardMap.values(),
        ];
      }
      await commitState();

      statusMessage.value = `Cards reordered in ${column.label}`;
      options.onCardReordered?.({ column: columnKey, ids: newCardIds });

      return { success: true };
    } catch (err: unknown) {
      // Rollback
      column.cards = snapshotCards;
      const message = err instanceof Error ? err.message : 'Failed to reorder cards';
      errorMessage.value = message;
      statusMessage.value = `Failed to reorder cards: ${message}`;
      options.onError?.(message);

      return { success: false, error: message };
    } finally {
      inFlightColumnKeys.value.delete(columnKey);
    }
  };

  const reorderColumns = async (
    newColumnKeys: string[]
  ): Promise<{ success: boolean; error?: string }> => {
    if (!canReorderColumns.value) {
      return { success: false, error: 'Column reordering is disabled' };
    }

    const currentKeys = columns.value.map((c) => c.key);
    if (JSON.stringify(currentKeys) === JSON.stringify(newColumnKeys)) {
      return { success: true };
    }

    const snapshotColumns = [...columns.value];
    errorMessage.value = null;

    // Optimistic update
    const colMap = new Map(columns.value.map((c) => [c.key, c]));
    const reordered: KanbanColumnPayload[] = [];

    for (const key of newColumnKeys) {
      const col = colMap.get(key);
      if (col) {
        reordered.push(col);
        colMap.delete(key);
      }
    }

    for (const remaining of colMap.values()) {
      reordered.push(remaining);
    }

    columns.value = reordered;
    statusMessage.value = 'Reordered columns';

    const endpoint = options.preferenceEndpoint ?? options.table?.meta?.preferenceEndpoint as string ?? '/zonvoir-table/preferences';
    const tableName = currentKanban.value?.name || currentKanban.value?.table || options.table?.name || options.table?.meta?.table as string || '';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: defaultHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({
          table: tableName,
          columns: [],
          settings: {
            kanban: {
              columns: newColumnKeys,
            },
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const message = errorData?.message ?? `Failed to save column order (status ${response.status})`;
        throw new Error(message);
      }

      const committedColumnMap = new Map(committedColumns.value.map((column) => [column.key, column]));
      committedColumns.value = [
        ...newColumnKeys.flatMap((key) => {
          const committedColumn = committedColumnMap.get(key);
          if (!committedColumn) return [];
          committedColumnMap.delete(key);
          return [committedColumn];
        }),
        ...committedColumnMap.values(),
      ];
      await commitState();

      options.onColumnsReordered?.(newColumnKeys);
      return { success: true };
    } catch (err: unknown) {
      // Rollback
      columns.value = snapshotColumns;
      const message = err instanceof Error ? err.message : 'Failed to save column order';
      errorMessage.value = message;
      statusMessage.value = `Failed to save column order: ${message}`;
      options.onError?.(message);

      return { success: false, error: message };
    }
  };

  const appendCards = (
    columnKey: string,
    newCards: KanbanCardPayload[],
    pagination: KanbanColumnPagination
  ): void => {
    const column = findColumn(columnKey);
    if (!column) {
      return;
    }

    const existingIds = new Set(column.cards.map((c) => c.id));
    const toAppend = newCards.filter((c) => !existingIds.has(c.id));

    column.cards.push(...toAppend);
    column.pagination = { ...pagination };
  };

  const loadMore = (columnKey: string): void => {
    const column = findColumn(columnKey);
    if (!column || !column.pagination.hasMore) {
      return;
    }

    const nextPage = column.pagination.page + 1;
    statusMessage.value = `Loading more cards for ${column.label}...`;
    options.onLoadMore?.({ column: columnKey, page: nextPage });
  };

  const clearError = (): void => {
    errorMessage.value = null;
  };

  return {
    columns,
    inFlightCardIds,
    inFlightColumnKeys,
    errorMessage,
    statusMessage,
    canMove,
    canReorderCards,
    canReorderColumns,
    findColumn,
    findCard,
    isValidDestination,
    updateCard,
    moveCard,
    reorderCards,
    reorderColumns,
    appendCards,
    loadMore,
    clearError,
    syncColumnsFromPayload,
  };
}

export type UseKanbanReturn = ReturnType<typeof useKanban>;
