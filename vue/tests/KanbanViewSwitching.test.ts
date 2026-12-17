import { mount } from '@vue/test-utils';
import { router } from '@inertiajs/vue3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Table, KanbanViewSwitcher } from '../src';
import { installTableTestHooks } from './tableTestUtils';
import type { TableResource } from '../src/types/table';

installTableTestHooks();

describe('Kanban View Switching & Table Integration', () => {
  const createBaseTableResource = (overrides: Partial<TableResource> = {}): TableResource => ({
    name: 'projects',
    columns: [
      { attribute: 'name', label: 'Name' },
      { attribute: 'status', label: 'Status' },
    ],
    rows: [
      { id: 1, name: 'Project Alpha', status: 'pending' },
      { id: 2, name: 'Project Beta', status: 'done' },
    ],
    views: {
      available: ['table', 'kanban'],
      active: 'table',
      default: 'table',
    },
    kanban: {
      table: 'App\\Tables\\ProjectsTable',
      name: 'projects',
      groupBy: 'status',
      capabilities: {
        move: true,
        reorderCards: true,
        reorderColumns: true,
      },
      state: {
        columns: { pending: 1, done: 1 },
      },
      queryString: {
        view: 'projects[view]',
        columns: 'projects[kanban][columns]',
      },
      endpoints: {
        move: '/zonvoir-table/kanban/move',
        reorder: '/zonvoir-table/kanban/reorder',
      },
      columns: [
        {
          key: 'pending',
          value: 'pending',
          label: 'Pending',
          metric: 1,
          pagination: { page: 1, perPage: 10, lastPage: 1, hasMore: false },
          cards: [{ id: 1, title: 'Project Alpha', group: 'pending' }],
        },
        {
          key: 'done',
          value: 'done',
          label: 'Done',
          metric: 1,
          pagination: { page: 1, perPage: 10, lastPage: 1, hasMore: false },
          cards: [{ id: 2, title: 'Project Beta', group: 'done' }],
        },
      ],
    },
    ...overrides,
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Table-only mode without view switcher', () => {
    const table = createBaseTableResource({
      views: {
        available: ['table'],
        active: 'table',
        default: 'table',
      },
      kanban: undefined,
    });

    const wrapper = mount(Table, {
      props: { table },
    });

    // View switcher should NOT be rendered
    expect(wrapper.find('[data-test="kanban-view-switcher"]').exists()).toBe(false);

    // Table view should be rendered
    expect(wrapper.find('[data-test="table-scroll-container"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="kanban-view-container"]').exists()).toBe(false);

    // Column toggle should be visible
    expect(wrapper.text()).toContain('Columns');
  });

  it('renders Kanban-only mode without view switcher', () => {
    const table = createBaseTableResource({
      views: {
        available: ['kanban'],
        active: 'kanban',
        default: 'kanban',
      },
    });

    const wrapper = mount(Table, {
      props: { table },
    });

    // View switcher should NOT be rendered
    expect(wrapper.find('[data-test="kanban-view-switcher"]').exists()).toBe(false);

    // Kanban board should be rendered
    expect(wrapper.find('[data-test="kanban-view-container"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="kanban-board"]').exists()).toBe(true);

    // Table view should NOT be rendered
    expect(wrapper.find('[data-test="table-scroll-container"]').exists()).toBe(false);

    // Column toggle should NOT be visible in Kanban mode
    expect(wrapper.text()).not.toContain('Columns');

    // Search input should still be rendered and usable
    expect(wrapper.find('input[type="search"]').exists()).toBe(true);
  });

  it('renders the backend kanban empty state inside empty columns', () => {
    const table = createBaseTableResource({
      views: {
        available: ['kanban'],
        active: 'kanban',
        default: 'kanban',
      },
    });
    table.kanban!.emptyState = {
      title: 'No employees found',
      message: 'Try adjusting your search or filters.',
      icon: 'heroicons:user-group',
    };
    table.kanban!.columns[1] = {
      ...table.kanban!.columns[1],
      metric: 0,
      cards: [],
    };

    const wrapper = mount(Table, { props: { table } });

    const emptyColumn = wrapper.get('[data-test="kanban-column-done"]');
    expect(emptyColumn.get('[data-test="kanban-empty-state"]').text()).toContain('No employees found');
    expect(wrapper.find('[data-test="kanban-board-columns"]').exists()).toBe(true);
  });

  it('uses solid table-aligned surfaces for Kanban in configured dark mode', () => {
    const table = createBaseTableResource({
      views: {
        available: ['kanban'],
        active: 'kanban',
        default: 'kanban',
      },
    });

    const wrapper = mount(Table, {
      props: { table, config: { darkMode: true } },
    });

    const rootClasses = wrapper.get('[data-test="zonvoir-table"]').classes();
    const columnClasses = wrapper.get('[data-test="kanban-column-pending"]').classes();
    const cardClasses = wrapper.get('[data-test="kanban-card-1"]').classes();

    expect(rootClasses).toContain('bg-slate-950');
    expect(rootClasses).not.toContain('bg-white');
    expect(columnClasses).toContain('dark:bg-slate-900');
    expect(columnClasses).not.toContain('dark:bg-slate-900/60');
    expect(cardClasses).toContain('dark:bg-slate-950');
  });

  it('refreshes an edited card through the Table Kanban integration', async () => {
    vi.mocked(router.visit).mockImplementation((_url, options) => {
      const callbacks = options as { onSuccess?: () => void; onFinish?: () => void };
      callbacks.onSuccess?.();
      callbacks.onFinish?.();
    });
    const table = createBaseTableResource({
      views: { available: ['kanban'], active: 'kanban', default: 'kanban' },
    });
    table.kanban!.cardColumns = [{
      attribute: 'status',
      label: 'Status',
      type: 'badge',
      sortable: false,
      toggleable: true,
      visible: true,
      alignment: 'left',
      meta: {},
      editor: null,
    }];
    table.kanban!.columns[0].cards[0].values = { status: 'pending' };
    table.kanban!.columns[0].cards[0]._column_editing = {
      status: {
        enabled: true,
        authorized: true,
        type: 'select',
        persisted: true,
        endpoint: '/zonvoir-table/columns/update',
        options: { pending: 'Pending', done: 'Done' },
      },
    };
    const wrapper = mount(Table, { props: { table }, attachTo: document.body });

    await wrapper.get('[data-test="kanban-card-1"] [data-test="editable-status"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-option-done"]')).not.toBeNull());
    document.querySelector<HTMLButtonElement>('[data-test="editable-option-done"]')?.click();

    await vi.waitFor(() => expect(router.visit).toHaveBeenCalledWith(
      '/zonvoir-table/columns/update',
      expect.objectContaining({
        method: 'post',
        preserveScroll: true,
        preserveState: false,
        data: expect.objectContaining({ column: 'status', source: 'kanban', value: 'done' }),
      }),
    ));
    expect(wrapper.find('[data-test="kanban-column-pending"] [data-test="kanban-card-1"]').exists()).toBe(true);
  });

  it('renders View Switcher when both Table and Kanban modes are available', () => {
    const table = createBaseTableResource();

    const wrapper = mount(Table, {
      props: { table },
    });

    const switcher = wrapper.find('[data-test="kanban-view-switcher"]');
    expect(switcher.exists()).toBe(true);
    expect(switcher.find('[data-test="view-switcher-table"]').exists()).toBe(true);
    expect(switcher.find('[data-test="view-switcher-kanban"]').exists()).toBe(true);
  });

  it('uses the defaultView prop when there is no explicit view selection', () => {
    const table = createBaseTableResource();
    const wrapper = mount(Table, { props: { table, defaultView: 'kanban' } });
    expect(wrapper.get('[data-test="view-switcher-kanban"]').attributes('aria-selected')).toBe('true');
  });

  it('keeps an explicit URL view ahead of the defaultView prop', () => {
    const originalUrl = window.location.href;
    try {
      window.history.replaceState(null, '', '?projects%5Bview%5D=table');
      const table = createBaseTableResource();
      const wrapper = mount(Table, { props: { table, defaultView: 'kanban' } });
      expect(wrapper.get('[data-test="view-switcher-table"]').attributes('aria-selected')).toBe('true');
    } finally {
      window.history.replaceState(null, '', originalUrl);
    }
  });

  it('switches from Table to Kanban view on toggle click with URL persistence', async () => {
    const table = createBaseTableResource();

    const wrapper = mount(Table, {
      props: { table },
    });

    // Initial state: table view
    expect(wrapper.find('[data-test="table-scroll-container"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="kanban-view-container"]').exists()).toBe(false);

    // Click Kanban view
    const kanbanBtn = wrapper.find('[data-test="view-switcher-kanban"]');
    await kanbanBtn.trigger('click');

    // Emits view-change
    expect(wrapper.emitted('view-change')).toBeTruthy();
    expect(wrapper.emitted('view-change')![0][0]).toBe('kanban');

    // Calls router.visit preserving state and scroll with named query string
    expect(router.visit).toHaveBeenCalledWith(
      expect.stringContaining('projects%5Bview%5D=kanban'),
      expect.objectContaining({
        preserveState: true,
        preserveScroll: true,
      })
    );
  });

  it('isolates named tables in URL parameters', async () => {
    // Unnamed table
    const unnamedTable = createBaseTableResource({
      name: '',
      kanban: {
        ...createBaseTableResource().kanban!,
        queryString: { view: 'view', columns: 'kanban[columns]' },
      },
    });

    const wrapper = mount(Table, {
      props: { table: unnamedTable },
    });

    await wrapper.find('[data-test="view-switcher-kanban"]').trigger('click');
    expect(router.visit).toHaveBeenCalledWith(
      expect.stringContaining('view=kanban'),
      expect.anything()
    );
  });

  it('preserves existing search and filter query parameters when switching views', async () => {
    // Mock window.location.search with an active search
    Object.defineProperty(window, 'location', {
      value: new URL('http://localhost/app?search=urgent&filter=active'),
      writable: true,
      configurable: true,
    });

    const table = createBaseTableResource();
    const wrapper = mount(Table, {
      props: { table },
    });

    await wrapper.find('[data-test="view-switcher-kanban"]').trigger('click');

    const visitedUrl = vi.mocked(router.visit).mock.calls[0][0] as string;
    expect(visitedUrl).toContain('search=urgent');
    expect(visitedUrl).toContain('filter=active');
    expect(visitedUrl).toContain('projects%5Bview%5D=kanban');
  });

  it('preserves active view when search is typed in Kanban view', async () => {
    vi.useFakeTimers();

    Object.defineProperty(window, 'location', {
      value: new URL('http://localhost/app?projects[view]=kanban'),
      writable: true,
      configurable: true,
    });

    const table = createBaseTableResource({
      views: { available: ['table', 'kanban'], active: 'kanban', default: 'table' },
    });

    const wrapper = mount(Table, {
      props: { table, searchDebounce: 100 },
    });

    const searchInput = wrapper.find('input[type="search"]');
    await searchInput.setValue('bugfix');
    vi.advanceTimersByTime(150);

    const visitedUrl = vi.mocked(router.visit).mock.calls[0][0] as string;
    expect(visitedUrl).toContain('projects%5Bview%5D=kanban');
    expect(visitedUrl).toContain('projects%5Bsearch%5D=bugfix');
  });

  it('supports keyboard navigation between views in KanbanViewSwitcher', async () => {
    const wrapper = mount(KanbanViewSwitcher, {
      attachTo: document.body,
      props: {
        activeView: 'table',
        availableViews: ['table', 'kanban'],
      },
    });

    const tableBtn = wrapper.find('[data-test="view-switcher-table"]');
    expect(tableBtn.attributes('aria-selected')).toBe('true');
    expect(tableBtn.attributes('tabindex')).toBe('0');

    const kanbanBtn = wrapper.find('[data-test="view-switcher-kanban"]');
    expect(kanbanBtn.attributes('aria-selected')).toBe('false');
    expect(kanbanBtn.attributes('tabindex')).toBe('-1');

    // Arrow right switches to Kanban
    (tableBtn.element as HTMLElement).focus();
    await tableBtn.trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:activeView')![0][0]).toBe('kanban');
    expect(document.activeElement).toBe(kanbanBtn.element);

    // Arrow left switches back to Table
    await wrapper.setProps({ activeView: 'kanban' });
    await kanbanBtn.trigger('keydown', { key: 'ArrowLeft' });
    expect(wrapper.emitted('update:activeView')![1][0]).toBe('table');
    expect(document.activeElement).toBe(tableBtn.element);
  });

  it('renders custom view-switcher slot when provided', () => {
    const table = createBaseTableResource();
    const wrapper = mount(Table, {
      props: { table },
      slots: {
        'view-switcher': '<div class="custom-switcher">Custom Switcher</div>',
      },
    });

    expect(wrapper.find('.custom-switcher').exists()).toBe(true);
    expect(wrapper.find('.custom-switcher').text()).toBe('Custom Switcher');
  });
});
