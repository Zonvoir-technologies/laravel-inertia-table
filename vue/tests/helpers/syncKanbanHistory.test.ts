import { router } from '@inertiajs/vue3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { syncKanbanHistory } from '../../src/helpers/syncKanbanHistory';
import type { KanbanPayload } from '../../src/types/table';

const kanban = (name: string): KanbanPayload => ({
  table: 'App\\Tables\\TasksTable',
  name,
  groupBy: 'status',
  capabilities: { move: true, reorderCards: true, reorderColumns: true },
  state: { columns: {} },
  queryString: { view: `${name}[view]`, columns: `${name}[kanban][columns]` },
  endpoints: { move: '/move', reorder: '/reorder' },
  columns: [
    {
      key: 'todo', value: 'todo', label: 'Todo', metric: 1,
      pagination: { page: 1, perPage: 25, lastPage: 1, hasMore: false },
      cards: [{ id: 1, title: 'Old task', group: 'todo' }],
    },
    {
      key: 'done', value: 'done', label: 'Done', metric: 0,
      pagination: { page: 1, perPage: 25, lastPage: 1, hasMore: false },
      cards: [],
    },
  ],
});

describe('syncKanbanHistory', () => {
  beforeEach(() => {
    vi.mocked(router.replace).mockClear();
  });

  it('replaces only the matching board columns and preserves all other page state', async () => {
    const projects = kanban('projects');
    const secondary = kanban('secondary');
    const committedColumns = [
      { ...projects.columns[0], cards: [], metric: 1 },
      {
        ...projects.columns[1],
        cards: [
          { id: 1, title: 'Old task', group: 'done' },
          { id: 9, title: 'Previously loaded task', group: 'done' },
        ],
        metric: 0,
      },
    ];

    await syncKanbanHistory(projects, undefined, committedColumns);

    expect(router.replace).toHaveBeenCalledTimes(1);
    const options = vi.mocked(router.replace).mock.calls[0][0] as {
      preserveState: boolean;
      preserveScroll: boolean;
      props: (props: Record<string, unknown>) => Record<string, unknown>;
    };
    const filters = [{ key: 'status', value: 'active' }];
    const currentProps = {
      projects: { name: 'projects', state: { search: 'urgent', filters }, kanban: projects },
      secondary: { name: 'secondary', kanban: secondary },
      unrelated: { page: 3 },
    };

    const updated = options.props(currentProps) as typeof currentProps;

    expect(options.preserveState).toBe(true);
    expect(options.preserveScroll).toBe(true);
    expect(updated.projects.kanban.columns[1].cards.map((card) => card.id)).toEqual([1, 9]);
    expect(updated.projects.state).toEqual({ search: 'urgent', filters });
    expect(updated.secondary).toBe(currentProps.secondary);
    expect(updated.unrelated).toBe(currentProps.unrelated);
  });
});
