import { nextTick, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useKanban } from '../../src/composables/useKanban';
import type { KanbanPayload, TableColumn } from '../../src/types/table';

describe('useKanban composable', () => {
  const createSamplePayload = (): KanbanPayload => ({
    table: 'App\\Tables\\TasksTable',
    name: 'tasks',
    groupBy: 'status',
    capabilities: {
      move: true,
      reorderCards: true,
      reorderColumns: true,
    },
    state: {
      columns: { todo: 1, done: 1 },
    },
    queryString: {
      view: 'tasks[view]',
      columns: 'tasks[kanban][columns]',
    },
    endpoints: {
      move: '/zonvoir-table/kanban/move',
      reorder: '/zonvoir-table/kanban/reorder',
    },
    columns: [
      {
        key: 'todo',
        value: 'todo',
        label: 'To Do',
        meta: { color: 'blue' },
        metric: 8,
        pagination: { page: 1, perPage: 10, lastPage: 2, hasMore: true },
        cards: [
          {
            id: 1,
            title: 'Task 1',
            description: 'First task',
            group: 'todo',
            order: 1,
            allowed: { destinations: ['done'], reorder: true },
          },
          {
            id: 2,
            title: 'Task 2',
            description: 'Second task',
            group: 'todo',
            order: 2,
            allowed: { destinations: ['done'], reorder: true },
          },
        ],
      },
      {
        key: 'done',
        value: 'done',
        label: 'Done',
        meta: {},
        metric: 5,
        pagination: { page: 1, perPage: 10, lastPage: 1, hasMore: false },
        cards: [
          {
            id: 3,
            title: 'Task 3',
            description: 'Finished task',
            group: 'done',
            order: 1,
            allowed: { destinations: ['todo'], reorder: true },
          },
        ],
      },
    ],
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes columns from payload', () => {
    const payload = createSamplePayload();
    const { columns, canMove, canReorderCards, canReorderColumns } = useKanban(payload);

    expect(columns.value).toHaveLength(2);
    expect(columns.value[0].label).toBe('To Do');
    expect(columns.value[0].cards).toHaveLength(2);
    expect(columns.value[1].cards).toHaveLength(1);
    expect(canMove.value).toBe(true);
    expect(canReorderCards.value).toBe(true);
    expect(canReorderColumns.value).toBe(true);
  });

  it('validates allowed destination columns', () => {
    const payload = createSamplePayload();
    const { isValidDestination, columns } = useKanban(payload);

    const card1 = columns.value[0].cards[0];
    expect(isValidDestination(card1, 'done')).toBe(true);
    expect(isValidDestination(card1, 'todo')).toBe(false); // same column
    expect(isValidDestination(card1, 'invalid')).toBe(false);
  });

  it('moves a card between columns optimistically and calls move endpoint', async () => {
    const payload = createSamplePayload();
    const onCardMoved = vi.fn();
    const onStateCommitted = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, card: { id: 1, title: 'Task 1', group: 'done' } }),
    } as Response);

    const { columns, moveCard, inFlightCardIds, statusMessage } = useKanban(payload, { onCardMoved, onStateCommitted });

    const movePromise = moveCard(1, 'done');
    expect(inFlightCardIds.value.has('1')).toBe(true);

    const result = await movePromise;
    expect(result.success).toBe(true);
    expect(inFlightCardIds.value.has('1')).toBe(false);

    // Card should be moved from todo to done
    expect(columns.value[0].cards).toHaveLength(1);
    expect(columns.value[0].metric).toBe(8);
    expect(columns.value[1].cards).toHaveLength(2);
    expect(columns.value[1].metric).toBe(5);
    expect(columns.value[1].cards.map((c) => c.id)).toContain(1);

    expect(fetchSpy).toHaveBeenCalledWith('/zonvoir-table/kanban/move', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        table: 'App\\Tables\\TasksTable',
        name: 'tasks',
        id: 1,
        destination: 'done',
      }),
    }));

    expect(onCardMoved).toHaveBeenCalledWith(expect.objectContaining({
      cardId: 1,
      fromColumn: 'todo',
      toColumn: 'done',
    }));
    expect(onStateCommitted).toHaveBeenCalledTimes(1);
    expect(onStateCommitted.mock.calls[0][0][0].cards.map((card: { id: number }) => card.id)).toEqual([2]);
    expect(onStateCommitted.mock.calls[0][0][1].cards.map((card: { id: number }) => card.id)).toEqual([3, 1]);

    expect(statusMessage.value).toContain('Task 1');
  });

  it('rolls back card move on API error', async () => {
    const payload = createSamplePayload();
    const onError = vi.fn();
    const onStateCommitted = vi.fn();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Forbidden movement' }),
    } as Response);

    const { columns, moveCard, errorMessage } = useKanban(payload, { onError, onStateCommitted });

    const result = await moveCard(1, 'done');
    expect(result.success).toBe(false);
    expect(errorMessage.value).toBe('Forbidden movement');
    expect(onError).toHaveBeenCalledWith('Forbidden movement');

    // Should have rolled back
    expect(columns.value[0].cards).toHaveLength(2);
    expect(columns.value[0].metric).toBe(8);
    expect(columns.value[1].cards).toHaveLength(1);
    expect(columns.value[1].metric).toBe(5);
    expect(onStateCommitted).not.toHaveBeenCalled();
  });

  it('prevents duplicate move mutations when already in flight', async () => {
    const payload = createSamplePayload();
    let resolveFirst: (value: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise((resolve) => {
      resolveFirst = resolve;
    }));

    const { moveCard, inFlightCardIds } = useKanban(payload);

    const first = moveCard(1, 'done');
    expect(inFlightCardIds.value.has('1')).toBe(true);

    const second = await moveCard(1, 'done');
    expect(second.success).toBe(false);
    expect(second.error).toBe('Card mutation already in flight');

    resolveFirst!({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);
    await first;
  });

  it('reorders cards within a column optimistically and persists', async () => {
    const payload = createSamplePayload();
    const onCardReordered = vi.fn();
    const onStateCommitted = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);

    const { columns, reorderCards } = useKanban(payload, { onCardReordered, onStateCommitted });

    const result = await reorderCards('todo', [2, 1]);
    expect(result.success).toBe(true);

    expect(columns.value[0].cards.map((c) => c.id)).toEqual([2, 1]);
    expect(fetchSpy).toHaveBeenCalledWith('/zonvoir-table/kanban/reorder', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        table: 'App\\Tables\\TasksTable',
        name: 'tasks',
        column: 'todo',
        ids: [2, 1],
      }),
    }));
    expect(onCardReordered).toHaveBeenCalledWith({ column: 'todo', ids: [2, 1] });
    expect(onStateCommitted.mock.calls[0][0][0].cards.map((card: { id: number }) => card.id)).toEqual([2, 1]);
  });

  it('rolls back card reordering on server failure', async () => {
    const payload = createSamplePayload();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Server error' }),
    } as Response);

    const { columns, reorderCards, errorMessage } = useKanban(payload);

    const result = await reorderCards('todo', [2, 1]);
    expect(result.success).toBe(false);
    expect(errorMessage.value).toBe('Server error');

    // Should have restored original order [1, 2]
    expect(columns.value[0].cards.map((c) => c.id)).toEqual([1, 2]);
  });

  it('reorders columns and persists preferences', async () => {
    const payload = createSamplePayload();
    const onColumnsReordered = vi.fn();
    const onStateCommitted = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);

    const { columns, reorderColumns } = useKanban(payload, { onColumnsReordered, onStateCommitted });

    const result = await reorderColumns(['done', 'todo']);
    expect(result.success).toBe(true);

    expect(columns.value.map((c) => c.key)).toEqual(['done', 'todo']);
    expect(fetchSpy).toHaveBeenCalledWith('/zonvoir-table/preferences', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        table: 'tasks',
        columns: [],
        settings: {
          kanban: {
            columns: ['done', 'todo'],
          },
        },
      }),
    }));
    expect(onColumnsReordered).toHaveBeenCalledWith(['done', 'todo']);
    expect(onStateCommitted.mock.calls[0][0].map((column: { key: string }) => column.key)).toEqual(['done', 'todo']);
  });

  it('rolls back column reorder on failure', async () => {
    const payload = createSamplePayload();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Failed to save' }),
    } as Response);

    const { columns, reorderColumns } = useKanban(payload);

    const result = await reorderColumns(['done', 'todo']);
    expect(result.success).toBe(false);
    expect(columns.value.map((c) => c.key)).toEqual(['todo', 'done']);
  });

  it('appends cards on incremental page load without duplicating or affecting other columns', async () => {
    const payloadRef = ref(createSamplePayload());
    const onStateCommitted = vi.fn();
    const { columns, moveCard } = useKanban(payloadRef, { onStateCommitted });

    expect(columns.value[0].cards).toHaveLength(2);
    expect(columns.value[1].cards).toHaveLength(1);

    // Simulate new payload arriving for page 2 of todo column
    const updatedPayload = createSamplePayload();
    updatedPayload.columns[0].pagination = { page: 2, perPage: 10, lastPage: 2, hasMore: false };
    updatedPayload.columns[0].cards = [
      { id: 4, title: 'Task 4', description: 'Page 2 task', group: 'todo' },
    ];

    payloadRef.value = updatedPayload;
    await nextTick();

    // The todo column should have appended Task 4 (total 3 cards)
    expect(columns.value[0].cards).toHaveLength(3);
    expect(columns.value[0].cards.map((c) => c.id)).toEqual([1, 2, 4]);

    // The done column should remain untouched
    expect(columns.value[1].cards).toHaveLength(1);
    expect(columns.value[1].cards[0].id).toBe(3);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);
    await moveCard(1, 'done');

    expect(onStateCommitted.mock.calls[0][0][0].cards.map((card: { id: number }) => card.id)).toEqual([2, 4]);
  });

  it('replaces stale cards when the dataset changes during pagination', async () => {
    const payloadRef = ref(createSamplePayload());
    const dataKey = ref('search=old');
    const { columns } = useKanban(payloadRef, { dataKey });

    const filteredPayload = createSamplePayload();
    filteredPayload.columns[0].pagination = { page: 2, perPage: 10, lastPage: 2, hasMore: false };
    filteredPayload.columns[0].cards = [
      { id: 4, title: 'Filtered task', description: null, group: 'todo' },
    ];
    dataKey.value = 'search=new';
    payloadRef.value = filteredPayload;
    await nextTick();

    expect(columns.value[0].cards.map((card) => card.id)).toEqual([4]);
  });

  it('triggers onLoadMore callback when loadMore is called', () => {
    const payload = createSamplePayload();
    const onLoadMore = vi.fn();
    const { loadMore } = useKanban(payload, { onLoadMore });

    loadMore('todo');
    expect(onLoadMore).toHaveBeenCalledWith({ column: 'todo', page: 2 });

    // Done has hasMore: false, so loadMore should not trigger
    loadMore('done');
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('commits inline card edits to the history snapshot', () => {
    const payload = createSamplePayload();
    payload.displayAttributes = { title: 'title', description: null, avatar: null };
    const onStateCommitted = vi.fn();
    const { updateCard } = useKanban(payload, { onStateCommitted });
    const titleColumn = {
      attribute: 'title', label: 'Title', type: 'text', sortable: false,
      toggleable: true, visible: true, alignment: 'left', meta: {}, editor: null,
    } as TableColumn;

    updateCard(1, titleColumn, 'Renamed task');

    const committedCard = onStateCommitted.mock.calls[0][0][0].cards[0];
    expect(committedCard.title).toBe('Renamed task');
    expect(committedCard.values.title).toBe('Renamed task');
  });

  it('updates card title and description when configured via titleColumn and descriptionColumn attributes', () => {
    const payload = createSamplePayload();
    payload.titleColumn = {
      attribute: 'task_name', label: 'Name', type: 'text', sortable: false,
      toggleable: true, visible: true, alignment: 'left', meta: {}, editor: null,
    } as TableColumn;
    payload.descriptionColumn = {
      attribute: 'summary', label: 'Summary', type: 'text', sortable: false,
      toggleable: true, visible: true, alignment: 'left', meta: {}, editor: null,
    } as TableColumn;

    const onStateCommitted = vi.fn();
    const { updateCard, columns } = useKanban(payload, { onStateCommitted });

    updateCard(1, payload.titleColumn, 'Custom Title');
    updateCard(1, payload.descriptionColumn, 'Custom Summary');

    const card = columns.value[0].cards[0];
    expect(card.title).toBe('Custom Title');
    expect(card.description).toBe('Custom Summary');
    expect(card.values?.task_name).toBe('Custom Title');
    expect(card.values?.summary).toBe('Custom Summary');

    const committedCard = onStateCommitted.mock.calls.at(-1)![0][0].cards[0];
    expect(committedCard.title).toBe('Custom Title');
    expect(committedCard.description).toBe('Custom Summary');
  });

  it('keeps all successful moves in one committed snapshot', async () => {
    const payload = createSamplePayload();
    const onStateCommitted = vi.fn();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);
    const { moveCard } = useKanban(payload, { onStateCommitted });

    await moveCard(1, 'done');
    await moveCard(3, 'todo');

    const latestColumns = onStateCommitted.mock.calls.at(-1)![0];
    expect(latestColumns[0].cards.map((card: { id: number }) => card.id)).toEqual([2, 3]);
    expect(latestColumns[1].cards.map((card: { id: number }) => card.id)).toEqual([1]);
    expect(latestColumns.map((column: { metric: number }) => column.metric)).toEqual([8, 5]);
  });
});
