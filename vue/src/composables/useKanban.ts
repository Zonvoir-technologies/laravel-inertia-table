import { router } from '@inertiajs/vue3';
import { computed, ref, toValue, unref, watch, type MaybeRef, type MaybeRefOrGetter, type Ref } from 'vue';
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
import { jsonRequestHeaders } from '../helpers/requestHeaders';
import { sameOriginUrl } from '../helpers/safeUrl';

export interface UseKanbanOptions {
  table?: MaybeRef<TableDefinition | undefined>;
  useInertia?: MaybeRef<boolean>;
  dataKey?: MaybeRefOrGetter<string | undefined>;
  preferenceEndpoint?: string;
  onCardMoved?: (payload: { cardId: string | number; fromColumn: string; toColumn: string; card?: KanbanCardPayload }) => void;
  onCardReordered?: (payload: { column: string; ids: Array<string | number> }) => void;
  onColumnsReordered?: (columnKeys: string[]) => void;
  onStateCommitted?: (columns: KanbanColumnPayload[]) => void | Promise<void>;
  onLoadMore?: (payload: { column: string; page: number }) => void;
  onError?: (error: string) => void;
}

type KanbanMutationResponse = {
  ok?: boolean;
  card?: KanbanCardPayload;
};

const mutationEndpoint = (value: string): string => {
  const endpoint = sameOriginUrl(value);
  if (!endpoint) throw new Error('Mutation endpoint must use the same origin');
  return endpoint;
};

const safeCardPatch = (value: KanbanCardPayload): Partial<KanbanCardPayload> =>
  Object.fromEntries(
    Object.entries(value).filter(([key]) => !['__proto__', 'prototype', 'constructor'].includes(key)),
  ) as Partial<KanbanCardPayload>;

const arraysEqual = <T extends string | number>(left: T[], right: T[]): boolean =>
  left.length === right.length && left.every((value, index) => String(value) === String(right[index]));

export function useKanban(
  kanbanSource: MaybeRef<KanbanPayload | undefined>,
  options: UseKanbanOptions = {}
) {
  const currentKanban = computed((): KanbanPayload | undefined => {
    return unref(kanbanSource);
  });

  const columns: Ref<KanbanColumnPayload[]> = ref<KanbanColumnPayload[]>([]);
  const committedColumns: Ref<KanbanColumnPayload[]> = ref<KanbanColumnPayload[]>([]);
  const inFlightCardIds = ref<Set<string>>(new Set());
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
    sameDataSet: boolean,
  ): KanbanColumnPayload[] => {
    const existingMap = new Map(existingColumns.map((column) => [column.key, column]));

    return payload.columns.map((newColumn) => {
      const existing = existingMap.get(newColumn.key);
      const isIncremental = existing
        && sameDataSet
        && newColumn.pagination.page === existing.pagination.page + 1;

      const isOlderPage = existing
        && sameDataSet
        && newColumn.pagination.page < existing.pagination.page;

      if (isIncremental) {
        const existingCardIds = new Set(existing.cards.map((card) => String(card.id)));
        return {
          ...newColumn,
          cards: [
            ...existing.cards,
            ...newColumn.cards.filter((card) => !existingCardIds.has(String(card.id))),
          ],
          metric: newColumn.metric,
          pagination: { ...newColumn.pagination },
        };
      }

      if (isOlderPage) {
        return {
          ...newColumn,
          cards: existing.cards,
          pagination: { ...existing.pagination },
        };
      }

      return cloneColumn(newColumn);
    });
  };

  let previousDataKey: string | undefined;
  const syncColumnsFromPayload = (payload: KanbanPayload | undefined, dataKey = toValue(options.dataKey)) => {
    if (!payload?.columns) {
      columns.value = [];
      committedColumns.value = [];
      return;
    }

    const sameDataSet = previousDataKey === undefined || dataKey === previousDataKey;
    columns.value = mergeColumnsFromPayload(payload, columns.value, sameDataSet);
    committedColumns.value = mergeColumnsFromPayload(payload, committedColumns.value, sameDataSet);
    previousDataKey = dataKey;
  };

  watch(
    [currentKanban, () => toValue(options.dataKey)] as const,
    ([payload, dataKey]) => {
      syncColumnsFromPayload(payload, dataKey);
    },
    { immediate: true }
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
    const cardKey = String(cardId);
    if (inFlightCardIds.value.has(cardKey)) {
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

    inFlightCardIds.value.add(cardKey);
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

    const configuredEndpoint = currentKanban.value?.endpoints?.move ?? '/zonvoir-table/kanban/move';
    const table = unref(options.table);
    const payload = {
      table: currentKanban.value?.table ?? table?.meta?.table ?? '',
      name: currentKanban.value?.name ?? table?.name ?? null,
      id: cardId,
      destination: destinationColumnKey,
    };

    try {
      const endpoint = mutationEndpoint(configuredEndpoint);
      // An Inertia mutation reloads the page, which only carries one page per column.
      const usesInertia = Boolean(unref(options.useInertia))
        && !columns.value.some((column) => column.pagination.page > 1);
      const data = usesInertia
        ? await new Promise<KanbanMutationResponse>((resolve, reject) => {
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
        : await (async (): Promise<KanbanMutationResponse> => {
            const response = await fetch(endpoint, {
              method: 'POST',
              headers: jsonRequestHeaders(),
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
        Object.assign(movedCard, safeCardPatch(data.card));
      }

      if (!usesInertia) {
        const committedCardInfo = findCardIn(committedColumns.value, cardId);
        const committedDestination = committedColumns.value.find((column) => column.key === destinationColumnKey);
        if (committedCardInfo && committedDestination) {
          committedCardInfo.column.cards.splice(committedCardInfo.index, 1);
          const committedCard = {
            ...committedCardInfo.card,
            ...(data?.card ? safeCardPatch(data.card) : {}),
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
    } catch (err) {
      // Rollback
      sourceCol.cards = snapshotSourceCards;
      destCol.cards = snapshotDestCards;

      const message = err instanceof Error ? err.message : 'Failed to move card';
      errorMessage.value = message;
      statusMessage.value = `Failed to move card: ${message}`;
      options.onError?.(message);

      return { success: false, error: message };
    } finally {
      inFlightCardIds.value.delete(cardKey);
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
    if (arraysEqual(currentIds, newCardIds)) {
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

    const configuredEndpoint = currentKanban.value?.endpoints?.reorder ?? '/zonvoir-table/kanban/reorder';
    const table = unref(options.table);
    const payload = {
      table: currentKanban.value?.table ?? table?.meta?.table ?? '',
      name: currentKanban.value?.name ?? table?.name ?? null,
      column: columnKey,
      ids: newCardIds,
    };

    try {
      const endpoint = mutationEndpoint(configuredEndpoint);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: jsonRequestHeaders(),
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
    } catch (err) {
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
    if (arraysEqual(currentKeys, newColumnKeys)) {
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

    const table = unref(options.table);
    const configuredEndpoint = options.preferenceEndpoint ?? table?.meta?.preferenceEndpoint as string ?? '/zonvoir-table/preferences';
    const tableName = currentKanban.value?.name || currentKanban.value?.table || table?.name || table?.meta?.table as string || '';

    try {
      const endpoint = mutationEndpoint(configuredEndpoint);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: jsonRequestHeaders(),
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
    } catch (err) {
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

    const existingIds = new Set(column.cards.map((c) => String(c.id)));
    const toAppend = newCards.filter((c) => !existingIds.has(String(c.id)));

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
