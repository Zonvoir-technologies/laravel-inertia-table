import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from '@inertiajs/vue3';
import { KanbanBoard } from '../src';
import type { KanbanCardClickPayload, KanbanPayload, TableCellValue, TableColumn, TableDefinition } from '../src/types/table';
import { installTableTestHooks, makeTableDefinition } from './tableTestUtils';

installTableTestHooks();

describe('KanbanBoard.vue & Components', () => {
  const resolveInertiaVisit = (): void => {
    vi.mocked(router.visit).mockImplementation((_url, options) => {
      const callbacks = options as { onSuccess?: () => void; onFinish?: () => void };
      callbacks.onSuccess?.();
      callbacks.onFinish?.();
    });
  };

  const createBoardPayload = (): KanbanPayload => ({
    table: 'App\\Tables\\ProjectsTable',
    name: 'projects',
    groupBy: 'status',
    capabilities: {
      move: true,
      reorderCards: true,
      reorderColumns: true,
    },
    state: {
      columns: { todo: 1, in_progress: 1, done: 1 },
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
        key: 'todo',
        value: 'todo',
        label: 'To Do',
        meta: { priority: 'high' },
        metric: 11,
        pagination: { page: 1, perPage: 10, lastPage: 2, hasMore: true },
        cards: [
          {
            id: 101,
            title: 'Design UI',
            description: 'Create wireframes and mockups',
            values: { assignee: 'Alice', storyPoints: 5 },
            group: 'todo',
            order: 1,
            allowed: { destinations: ['in_progress', 'done'], reorder: true },
            actions: [
              { key: 'edit', label: 'Edit', type: 'custom' },
            ],
          },
          {
            id: 102,
            title: 'API Specs',
            description: 'Write OpenAPI docs',
            values: { assignee: 'Bob' },
            group: 'todo',
            order: 2,
            allowed: { destinations: ['in_progress'], reorder: true },
          },
        ],
      },
      {
        key: 'in_progress',
        value: 'in_progress',
        label: 'In Progress',
        meta: {},
        metric: 3,
        pagination: { page: 1, perPage: 10, lastPage: 1, hasMore: false },
        cards: [
          {
            id: 103,
            title: 'Backend Controller',
            description: 'Implement Kanban mutation endpoints',
            values: { assignee: 'Charlie' },
            group: 'in_progress',
            order: 1,
            allowed: { destinations: ['todo', 'done'], reorder: true },
          },
        ],
      },
      {
        key: 'done',
        value: 'done',
        label: 'Completed',
        meta: {},
        metric: 0,
        pagination: { page: 1, perPage: 10, lastPage: 1, hasMore: false },
        cards: [],
      },
    ],
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders columns with backend metrics and metadata', () => {
    const payload = createBoardPayload();
    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
      },
    });

    expect(wrapper.find('[data-test="kanban-board"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="kanban-column-todo"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="kanban-column-in_progress"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="kanban-column-done"]').exists()).toBe(true);

    expect(wrapper.text()).toContain('To Do');
    expect(wrapper.text()).toContain('In Progress');
    expect(wrapper.text()).toContain('Completed');

    // Backend metric
    const todoColumn = wrapper.find('[data-test="kanban-column-todo"]');
    expect(todoColumn.find('[data-test="column-metric"]').text()).toBe('11');

    // Column metadata badge
    expect(todoColumn.find('[data-test="col-meta-priority"]').text()).toBe('high');
  });

  it('renders cards with title, description, metadata tags, and actions', () => {
    const payload = createBoardPayload();
    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
      },
    });

    const card = wrapper.find('[data-test="kanban-card-101"]');
    expect(card.exists()).toBe(true);
    expect(card.text()).toContain('Design UI');
    expect(card.text()).toContain('Create wireframes and mockups');
    expect(card.text()).toContain('Alice');
    expect(card.text()).toContain('5');

    // Row actions
    expect(card.find('button[aria-label="Row actions"]').exists()).toBe(true);
  });

  it('locks only the owning lane while a card action menu is open', async () => {
    const wrapper = mount(KanbanBoard, {
      props: { kanban: createBoardPayload() },
      attachTo: document.body,
    });
    const todoLane = wrapper.get('[data-test="kanban-column-todo"] [data-test="kanban-card-list"]');
    const trigger = wrapper.get('[data-test="kanban-card-101"] [data-test="card-move-trigger"]');

    await trigger.trigger('click');
    expect((todoLane.element as HTMLElement).style.overflowY).toBe('hidden');

    await trigger.trigger('click');
    expect((todoLane.element as HTMLElement).style.overflowY).toBe('');
  });

  it('renders the compact avatar card and falls back safely for missing content and broken images', async () => {
    const payload = createBoardPayload();
    payload.columns[0].cards[0].avatar = '/avatars/alice.png';
    payload.columns[0].cards[1].title = null;
    payload.columns[0].cards[1].description = null;

    const wrapper = mount(KanbanBoard, { props: { kanban: payload } });
    const firstCard = wrapper.find('[data-test="kanban-card-101"]');
    const secondCard = wrapper.find('[data-test="kanban-card-102"]');
    const avatar = firstCard.get('img');

    expect(avatar.attributes('src')).toBe('/avatars/alice.png');
    expect(avatar.attributes('alt')).toBe('Design UI avatar');
    await avatar.trigger('error');
    expect(firstCard.text()).toContain('DU');
    expect(secondCard.text()).toContain('Card 102');
    expect(secondCard.find('img').exists()).toBe(false);
  });

  it('emits an avatar-column interaction without clicking or dragging the card', async () => {
    const payload = createBoardPayload();
    payload.avatarColumn = {
      attribute: 'assignee_avatar',
      label: 'Assignee',
      type: 'image',
      sortable: false,
      toggleable: false,
      visible: true,
      alignment: 'left',
      meta: {},
      editor: { enabled: false, type: 'image-url', emit: 'edit-assignee' },
    };
    payload.columns[0].cards[0].avatar = '/avatars/alice.png';
    payload.columns[0].cards[0]._column_editing = {
      assignee_avatar: { enabled: false, type: 'image-url', emit: 'edit-assignee' },
    };
    const table = makeTableDefinition({ name: 'projects', kanban: payload });
    const wrapper = mount(KanbanBoard, { props: { kanban: payload, table } });

    await wrapper.get('[data-test="editable-assignee_avatar"]').trigger('click');

    expect(wrapper.emitted('card-column-click')?.[0]?.[0]).toMatchObject({
      name: 'edit-assignee',
      cardId: 101,
      columnId: 'todo',
      attribute: 'assignee_avatar',
    });
    expect(wrapper.emitted('card-click')).toBeFalsy();
  });

  it('submits avatar assignee changes through Inertia', async () => {
    resolveInertiaVisit();

    const payload = createBoardPayload();
    payload.avatarColumn = {
      attribute: 'assignee_id',
      label: 'Assignee',
      type: 'image',
      sortable: false,
      toggleable: false,
      visible: true,
      alignment: 'left',
      meta: {},
      editor: null,
    };
    payload.columns[0].cards[0].avatar = '/avatars/alice.png';
    payload.columns[0].cards[0].values = { ...payload.columns[0].cards[0].values, assignee_id: 1 };
    payload.columns[0].cards[0]._column_editing = {
      assignee_id: {
        enabled: true,
        authorized: true,
        type: 'select',
        persisted: true,
        endpoint: '/zonvoir-table/columns/update',
        options: { 1: 'Alice', 2: 'Bob' },
      },
    };

    const table = makeTableDefinition({ name: 'projects', kanban: payload });
    const wrapper = mount(KanbanBoard, { props: { kanban: payload, table }, attachTo: document.body });

    await wrapper.get('[data-test="editable-assignee_id"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-option-2"]')).not.toBeNull());
    document.querySelector<HTMLButtonElement>('[data-test="editable-option-2"]')?.click();

    await vi.waitFor(() => expect(router.visit).toHaveBeenCalledWith(
      '/zonvoir-table/columns/update',
      expect.objectContaining({
        method: 'post',
        preserveScroll: true,
        preserveState: false,
        data: expect.objectContaining({ column: 'assignee_id', source: 'kanban', value: '2' }),
      }),
    ));
    expect(wrapper.get('[data-test="kanban-card-101"] img').attributes('src')).toBe('/avatars/alice.png');
    expect(wrapper.emitted('card-column-updated')).toBeFalsy();
  });

  it('submits column-backed card titles and descriptions through Inertia', async () => {
    resolveInertiaVisit();

    const payload = createBoardPayload();
    payload.displayAttributes = { title: 'task_name', description: 'details', avatar: null };
    payload.titleColumn = {
      attribute: 'task_name', label: 'Title', type: 'text', sortable: false,
      toggleable: false, visible: true, alignment: 'left', meta: {}, editor: null,
    };
    payload.descriptionColumn = {
      attribute: 'details', label: 'Description', type: 'text', sortable: false,
      toggleable: false, visible: true, alignment: 'left', meta: {}, editor: null,
    };
    payload.columns[0].cards[0].values = {
      ...payload.columns[0].cards[0].values,
      task_name: 'Design UI',
      details: 'Create wireframes and mockups',
    };
    payload.columns[0].cards[0]._column_editing = {
      task_name: {
        enabled: true, authorized: true, type: 'text', persisted: true,
        endpoint: '/zonvoir-table/columns/update',
      },
      details: {
        enabled: true, authorized: true, type: 'textarea', persisted: true,
        endpoint: '/zonvoir-table/columns/update',
      },
    };

    const table = makeTableDefinition({ name: 'projects', kanban: payload });
    const wrapper = mount(KanbanBoard, { props: { kanban: payload, table }, attachTo: document.body });

    await wrapper.get('[data-test="kanban-card-101"] [data-test="editable-task_name"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-input"]')).not.toBeNull());
    const titleInput = document.querySelector<HTMLInputElement>('[data-test="editable-input"]')!;
    expect(titleInput.parentElement?.classList.contains('text-sm')).toBe(true);
    expect(titleInput.parentElement?.classList.contains('font-medium')).toBe(true);
    expect(titleInput.parentElement?.classList.contains('leading-5')).toBe(true);
    titleInput.value = 'Updated title';
    titleInput.dispatchEvent(new Event('input', { bubbles: true }));
    titleInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await vi.waitFor(() => expect(router.visit).toHaveBeenCalledWith(
      '/zonvoir-table/columns/update',
      expect.objectContaining({
        data: expect.objectContaining({ column: 'task_name', value: 'Updated title' }),
      }),
    ));

    await wrapper.get('[data-test="kanban-card-101"] [data-test="editable-details"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-textarea"]')).not.toBeNull());
    const descriptionInput = document.querySelector<HTMLTextAreaElement>('[data-test="editable-textarea"]')!;
    descriptionInput.value = 'Updated description';
    descriptionInput.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector<HTMLButtonElement>('[data-test="editable-save"]')?.click();
    await vi.waitFor(() => expect(router.visit).toHaveBeenCalledTimes(2));
    expect(router.visit).toHaveBeenLastCalledWith(
      '/zonvoir-table/columns/update',
      expect.objectContaining({
        data: expect.objectContaining({ column: 'details', value: 'Updated description' }),
      }),
    );

    expect(wrapper.get('[data-test="kanban-card-101"]').text()).toContain('Create wireframes and mockups');
    expect(wrapper.find('[data-test="card-meta-task_name"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="card-meta-details"]').exists()).toBe(false);
  });

  it('emits editable card errors without rendering the message inside the card', async () => {
    vi.mocked(router.visit).mockImplementation((_url, options) => {
      const callbacks = options as {
        onError?: (errors: Record<string, string>) => void;
        onFinish?: () => void;
      };
      callbacks.onError?.({ value: 'The Title field must not be greater than 1 character.' });
      callbacks.onFinish?.();
    });

    const payload = createBoardPayload();
    payload.displayAttributes = { title: 'task_name', description: null, avatar: null };
    payload.titleColumn = {
      attribute: 'task_name', label: 'Title', type: 'text', sortable: false,
      toggleable: false, visible: true, alignment: 'left', meta: {}, editor: null,
    };
    payload.columns[0].cards[0].values = { task_name: 'A' };
    payload.columns[0].cards[0]._column_editing = {
      task_name: {
        enabled: true, authorized: true, type: 'text', persisted: true,
        endpoint: '/zonvoir-table/columns/update',
      },
    };

    const table = makeTableDefinition({ name: 'projects', kanban: payload });
    const wrapper = mount(KanbanBoard, { props: { kanban: payload, table }, attachTo: document.body });

    await wrapper.get('[data-test="kanban-card-101"] [data-test="editable-task_name"]').trigger('click');
    const input = document.querySelector<HTMLInputElement>('[data-test="editable-input"]')!;
    input.value = 'AB';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    await vi.waitFor(() => expect(wrapper.emitted('edit-error')?.[0]?.[0]).toBe('The Title field must not be greater than 1 character.'));
    expect(wrapper.get('[data-test="kanban-card-101"]').text()).not.toContain('must not be greater');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('refreshes the board through Inertia after an editable group change', async () => {
    resolveInertiaVisit();
    const payload = createBoardPayload();
    payload.cardColumns = [{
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
    payload.columns[0].cards[0].values = { status: 'todo' };
    payload.columns[0].cards[0]._column_editing = {
      status: {
        enabled: true,
        authorized: true,
        type: 'select',
        persisted: true,
        endpoint: '/zonvoir-table/columns/update',
        options: { todo: 'To Do', done: 'Done' },
      },
    };
    const table = makeTableDefinition({ name: 'projects', kanban: payload });
    const wrapper = mount(KanbanBoard, { props: { kanban: payload, table }, attachTo: document.body });

    await wrapper.get('[data-test="kanban-card-101"] [data-test="editable-status"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-option-done"]')).not.toBeNull());
    document.querySelector<HTMLButtonElement>('[data-test="editable-option-done"]')?.click();

    await vi.waitFor(() => expect(router.visit).toHaveBeenCalledWith(
      '/zonvoir-table/columns/update',
      expect.objectContaining({
        data: expect.objectContaining({ column: 'status', source: 'kanban', value: 'done' }),
      }),
    ));
    expect(wrapper.get('[data-test="kanban-column-todo"]').find('[data-test="kanban-card-101"]').exists()).toBe(true);
    expect(wrapper.get('[data-test="kanban-column-done"]').find('[data-test="kanban-card-101"]').exists()).toBe(false);
    expect(wrapper.emitted('card-column-updated')).toBeFalsy();
  });

  it('refreshes a bound card title through Inertia', async () => {
    resolveInertiaVisit();
    const payload = createBoardPayload();
    payload.displayAttributes = { title: 'first_name', description: null, avatar: null };
    payload.cardColumns = [{
      attribute: 'first_name',
      label: 'Name',
      type: 'text',
      sortable: false,
      toggleable: true,
      visible: true,
      alignment: 'left',
      meta: {},
      editor: null,
    }];
    payload.columns[0].cards[0].values = { first_name: 'Design UI' };
    payload.columns[0].cards[0]._column_editing = {
      first_name: {
        enabled: true,
        authorized: true,
        type: 'text',
        persisted: true,
        endpoint: '/zonvoir-table/columns/update',
      },
    };
    const table = makeTableDefinition({ name: 'projects', kanban: payload });
    const wrapper = mount(KanbanBoard, { props: { kanban: payload, table }, attachTo: document.body });

    await wrapper.get('[data-test="kanban-card-101"] [data-test="editable-first_name"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-input"]')).not.toBeNull());
    const input = document.querySelector<HTMLInputElement>('[data-test="editable-input"]')!;
    input.value = 'A';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    await vi.waitFor(() => expect(router.visit).toHaveBeenCalledWith(
      '/zonvoir-table/columns/update',
      expect.objectContaining({
        data: expect.objectContaining({ column: 'first_name', value: 'A' }),
      }),
    ));
    expect(wrapper.get('[data-test="kanban-card-101"]').attributes('aria-label')).toBe('Design UI');
  });

  it('refreshes a card badge value and color through Inertia when edited', async () => {
    resolveInertiaVisit();
    const payload = createBoardPayload();
    payload.groupBy = 'stage';
    payload.cardColumns = [{
      attribute: 'status',
      label: 'Status',
      type: 'badge',
      sortable: false,
      toggleable: true,
      visible: true,
      alignment: 'left',
      meta: {
        colors: { active: 'green', inactive: 'red' },
      },
      editor: null,
    }];
    payload.columns[0].cards[0].values = { status: 'inactive' };
    payload.columns[0].cards[0]._column_editing = {
      status: {
        enabled: true,
        authorized: true,
        type: 'select',
        persisted: true,
        endpoint: '/zonvoir-table/columns/update',
        options: { active: 'Active', inactive: 'Inactive' },
      },
    };
    const table = makeTableDefinition({
      name: 'employees',
      meta: { table: 'App\\Tables\\EmployeesTable' },
      kanban: payload,
    });
    const wrapper = mount(KanbanBoard, { props: { kanban: payload, table }, attachTo: document.body });

    expect(wrapper.get('[data-test="card-meta-status"]').text()).toContain('inactive');

    await wrapper.get('[data-test="kanban-card-101"] [data-test="editable-status"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-option-active"]')).not.toBeNull());
    document.querySelector<HTMLButtonElement>('[data-test="editable-option-active"]')?.click();

    await vi.waitFor(() => expect(router.visit).toHaveBeenCalledWith(
      '/zonvoir-table/columns/update',
      expect.objectContaining({
        data: expect.objectContaining({ column: 'status', value: 'active' }),
      }),
    ));
    expect(wrapper.get('[data-test="card-meta-status"]').text()).toContain('inactive');
    expect(wrapper.emitted('card-column-updated')).toBeFalsy();
  });

  it('emits a cancellable card-click before visiting the resolved row URL', async () => {
    const payload = createBoardPayload();
    payload.columns[0].cards[0]._url = {
      url: '/projects/101',
      preserveScroll: true,
      preserveState: false,
    };

    const wrapper = mount(KanbanBoard, { props: { kanban: payload } });
    await wrapper.get('[data-test="kanban-card-101"]').trigger('click');

    expect(wrapper.emitted('card-click')?.[0]?.[0]).toMatchObject({
      cardId: 101,
      columnId: 'todo',
      url: payload.columns[0].cards[0]._url,
    });
    expect(router.visit).toHaveBeenCalledWith('/projects/101', expect.objectContaining({
      preserveScroll: true,
      preserveState: false,
    }));

    vi.mocked(router.visit).mockClear();
    const customWrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
        onCardClick: (clickPayload: KanbanCardClickPayload) => clickPayload.event.preventDefault(),
      },
    });
    await customWrapper.get('[data-test="kanban-card-101"]').trigger('click');
    expect(router.visit).not.toHaveBeenCalled();
  });

  it('activates a card from read-only metadata and skips passive cards in the tab order', async () => {
    const payload = createBoardPayload();
    payload.columns[0].cards[0]._url = '/projects/101';
    payload.cardColumns = [{
      attribute: 'assignee', label: 'Assignee', type: 'text', sortable: false,
      toggleable: false, visible: true, alignment: 'left', meta: {}, editor: null,
    }];
    const wrapper = mount(KanbanBoard, { props: { kanban: payload } });
    const activeCard = wrapper.get('[data-test="kanban-card-101"]');
    expect(activeCard.attributes('tabindex')).toBe('0');
    expect(wrapper.get('[data-test="kanban-card-102"]').attributes('tabindex')).toBeUndefined();

    await activeCard.get('[data-test="card-meta-assignee"] .inline-flex.min-w-0.items-center').trigger('click');
    expect(wrapper.emitted('card-click')).toHaveLength(1);
    expect(router.visit).toHaveBeenCalledWith('/projects/101', expect.anything());
  });

  it('waits for a committed history update before navigating to a card URL', async () => {
    const payload = createBoardPayload();
    payload.displayAttributes = { title: 'title', description: null, avatar: null };
    payload.columns[0].cards[0]._url = '/projects/101';
    let finishHistoryUpdate: (() => void) | undefined;
    vi.mocked(router.replace).mockImplementationOnce((options) => {
      finishHistoryUpdate = () => options.onFinish?.();
    });
    const wrapper = mount(KanbanBoard, { props: { kanban: payload } });
    const titleColumn = {
      attribute: 'title', label: 'Title', type: 'text', sortable: false,
      toggleable: true, visible: true, alignment: 'left', meta: {}, editor: null,
    } as TableColumn;
    const exposed = wrapper.vm as typeof wrapper.vm & {
      updateCard: (cardId: number, column: TableColumn, value: TableCellValue) => void;
    };

    exposed.updateCard(101, titleColumn, 'Renamed');
    await wrapper.get('[data-test="kanban-card-101"]').trigger('click');
    await nextTick();

    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.visit).not.toHaveBeenCalled();

    finishHistoryUpdate?.();
    await vi.waitFor(() => expect(router.visit).toHaveBeenCalledWith('/projects/101', expect.anything()));
  });

  it('does not click or navigate after a card drag or from an action control', async () => {
    const payload = createBoardPayload();
    payload.columns[0].cards[0]._url = '/projects/101';
    const wrapper = mount(KanbanBoard, { props: { kanban: payload } });
    const card = wrapper.get('[data-test="kanban-card-101"]');

    await card.trigger('dragstart');
    await card.trigger('dragend');
    await card.trigger('click');
    expect(router.visit).not.toHaveBeenCalled();

    await card.get('[data-test="card-move-trigger"]').trigger('click');
    expect(wrapper.emitted('card-click')).toBeFalsy();
  });

  it('renders empty state for columns with no cards', () => {
    const payload = createBoardPayload();
    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
      },
    });

    const doneColumn = wrapper.find('[data-test="kanban-column-done"]');
    expect(doneColumn.find('[data-test="kanban-empty-state"]').exists()).toBe(true);
    expect(doneColumn.text()).toContain('No cards in this column');
  });

  it('renders the configured empty state inside an empty column', () => {
    const payload = createBoardPayload();
    payload.emptyState = {
      title: 'No employees found',
      message: 'Try adjusting your search or filters.',
      icon: 'heroicons:user-group',
      action: {
        key: 'create-employee',
        label: 'Create employee',
        type: 'link',
        url: { url: '/employees/create' },
      },
    };

    const wrapper = mount(KanbanBoard, { props: { kanban: payload } });
    const doneColumn = wrapper.get('[data-test="kanban-column-done"]');
    const emptyState = doneColumn.get('[data-test="kanban-empty-state"]');

    expect(emptyState.text()).toContain('No employees found');
    expect(emptyState.text()).toContain('Try adjusting your search or filters.');
    expect(emptyState.get('a').attributes('href')).toBe('/employees/create');
    expect(wrapper.find('[data-test="kanban-board-columns"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="kanban-card-101"]').exists()).toBe(true);
  });

  it('renders load more button for columns with hasMore true and emits load-more', async () => {
    const payload = createBoardPayload();
    payload.paginationMode = 'load-more';
    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
        autoVisit: false,
      },
    });

    const todoColumn = wrapper.find('[data-test="kanban-column-todo"]');
    const loadMoreBtn = todoColumn.find('[data-test="kanban-load-more"]');
    expect(loadMoreBtn.exists()).toBe(true);
    expect(loadMoreBtn.text()).toContain('Load more');

    // Column in_progress has hasMore: false
    const inProgressColumn = wrapper.find('[data-test="kanban-column-in_progress"]');
    expect(inProgressColumn.find('[data-test="kanban-load-more"]').exists()).toBe(false);

    await loadMoreBtn.trigger('click');
    expect(wrapper.emitted('load-more')).toBeTruthy();
    expect(wrapper.emitted('load-more')![0][0]).toEqual({ column: 'todo', page: 2 });
  });

  it('uses infinite scrolling by default and loads the next column page when visible', async () => {
    let observerCallback: IntersectionObserverCallback | undefined;
    const observe = vi.fn();

    vi.stubGlobal('IntersectionObserver', class IntersectionObserverMock {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }

      observe = observe;
      disconnect = vi.fn();
      unobserve = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = '';
      thresholds = [];
    });

    const payload = createBoardPayload();
    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
        autoVisit: false,
      },
    });

    const todoColumn = wrapper.find('[data-test="kanban-column-todo"]');
    expect(todoColumn.find('[data-test="kanban-infinite-scroll-sentinel"]').exists()).toBe(true);
    expect(todoColumn.find('[data-test="kanban-load-more"]').exists()).toBe(false);
    expect(observe).toHaveBeenCalled();

    observerCallback?.([
      { isIntersecting: true } as IntersectionObserverEntry,
    ], {} as IntersectionObserver);
    await nextTick();

    expect(wrapper.emitted('load-more')?.[0]?.[0]).toEqual({ column: 'todo', page: 2 });
  });

  it('offers a manual retry without repeatedly requesting an unchanged infinite-scroll page', async () => {
    let observerCallback: IntersectionObserverCallback | undefined;

    vi.stubGlobal('IntersectionObserver', class IntersectionObserverMock {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }

      observe = vi.fn();
      disconnect = vi.fn();
      unobserve = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = '';
      thresholds = [];
    });
    resolveInertiaVisit();

    const wrapper = mount(KanbanBoard, {
      props: { kanban: createBoardPayload() },
    });
    const visibleEntry = { isIntersecting: true } as IntersectionObserverEntry;

    observerCallback?.([visibleEntry], {} as IntersectionObserver);
    await nextTick();
    await nextTick();

    // The visit has finished, but the payload still reports page 1. A visible
    // sentinel must not start another request for page 2.
    observerCallback?.([visibleEntry], {} as IntersectionObserver);
    await nextTick();

    expect(wrapper.emitted('load-more')).toHaveLength(1);
    expect(router.visit).toHaveBeenCalledTimes(1);

    await wrapper.get('[data-test="kanban-column-todo"] [data-test="kanban-load-more"]').trigger('click');
    expect(wrapper.emitted('load-more')).toHaveLength(2);
    expect(router.visit).toHaveBeenCalledTimes(2);
  });

  it('keeps cards loaded in one column when another column advances its page', async () => {
    const initialPayload = createBoardPayload();
    initialPayload.columns[1].pagination = { page: 1, perPage: 1, lastPage: 2, hasMore: true };

    const wrapper = mount(KanbanBoard, {
      props: { kanban: initialPayload, autoVisit: false },
    });

    const firstColumnResponse = createBoardPayload();
    firstColumnResponse.columns[0] = {
      ...firstColumnResponse.columns[0],
      cards: [{
        id: 104,
        title: 'Loaded To Do card',
        values: {},
        group: 'todo',
      }],
      pagination: { page: 2, perPage: 10, lastPage: 2, hasMore: false },
    };
    firstColumnResponse.columns[1].pagination = { page: 1, perPage: 1, lastPage: 2, hasMore: true };
    await wrapper.setProps({ kanban: firstColumnResponse });

    expect(wrapper.get('[data-test="kanban-column-todo"]').text()).toContain('Loaded To Do card');

    const secondColumnResponse = createBoardPayload();
    secondColumnResponse.columns[1] = {
      ...secondColumnResponse.columns[1],
      cards: [{
        id: 105,
        title: 'Loaded In Progress card',
        values: {},
        group: 'in_progress',
      }],
      pagination: { page: 2, perPage: 1, lastPage: 2, hasMore: false },
    };
    await wrapper.setProps({ kanban: secondColumnResponse });

    const todoColumn = wrapper.get('[data-test="kanban-column-todo"]');
    const inProgressColumn = wrapper.get('[data-test="kanban-column-in_progress"]');
    expect(todoColumn.text()).toContain('Design UI');
    expect(todoColumn.text()).toContain('Loaded To Do card');
    expect(inProgressColumn.text()).toContain('Backend Controller');
    expect(inProgressColumn.text()).toContain('Loaded In Progress card');
  });

  it('replaces incrementally loaded cards when the search URL and payload change', async () => {
    const originalUrl = window.location.href;
    try {
      window.history.replaceState(null, '', '/projects');
      const initial = createBoardPayload();
      const wrapper = mount(KanbanBoard, { props: { kanban: initial, autoVisit: false } });
      const nextPage = createBoardPayload();
      nextPage.queryString = initial.queryString;
      nextPage.columns[0].cards = [{ id: 104, title: 'Next page', group: 'todo' }];
      nextPage.columns[0].pagination.page = 2;
      await wrapper.setProps({ kanban: nextPage });
      expect(wrapper.find('[data-test="kanban-card-101"]').exists()).toBe(true);
      expect(wrapper.find('[data-test="kanban-card-104"]').exists()).toBe(true);

      window.history.replaceState(null, '', '/projects?projects%5Bsearch%5D=filtered');
      const filtered = createBoardPayload();
      filtered.queryString = initial.queryString;
      filtered.columns[0].cards = [{ id: 105, title: 'Filtered result', group: 'todo' }];
      await wrapper.setProps({ kanban: filtered });
      expect(wrapper.find('[data-test="kanban-card-101"]').exists()).toBe(false);
      expect(wrapper.find('[data-test="kanban-card-104"]').exists()).toBe(false);
      expect(wrapper.get('[data-test="kanban-card-105"]').text()).toContain('Filtered result');
    } finally {
      window.history.replaceState(null, '', originalUrl);
    }
  });

  it('queues simultaneous pagination requests so Inertia does not cancel other columns', async () => {
    const payload = createBoardPayload();
    payload.paginationMode = 'load-more';
    payload.columns[1].pagination = { page: 1, perPage: 1, lastPage: 2, hasMore: true };
    const finishCallbacks: Array<() => void> = [];

    vi.mocked(router.visit).mockImplementation((_url, options) => {
      const callbacks = options as { onFinish?: () => void };
      if (callbacks.onFinish) finishCallbacks.push(callbacks.onFinish);
    });

    const wrapper = mount(KanbanBoard, { props: { kanban: payload } });
    const exposed = wrapper.vm as typeof wrapper.vm & {
      loadMore: (column: string) => void;
    };

    exposed.loadMore('todo');
    exposed.loadMore('in_progress');

    expect(router.visit).toHaveBeenCalledTimes(1);
    expect(vi.mocked(router.visit).mock.calls[0][0]).toContain('%5Btodo%5D%5Bpage%5D=2');

    finishCallbacks[0]();
    await nextTick();

    expect(router.visit).toHaveBeenCalledTimes(2);
    expect(vi.mocked(router.visit).mock.calls[1][0]).toContain('%5Bin_progress%5D%5Bpage%5D=2');
  });

  it('moves card to valid destination via accessible non-drag dropdown', async () => {
    const payload = createBoardPayload();
    resolveInertiaVisit();

    const wrapper = mount(KanbanBoard, {
      attachTo: document.body,
      props: {
        kanban: payload,
      },
    });

    const card = wrapper.find('[data-test="kanban-card-101"]');
    const moveTrigger = card.find('[data-test="card-move-trigger"]');
    await moveTrigger.trigger('click');
    await nextTick();

    // Click move to In Progress (teleported to body)
    const moveToInProgress = document.body.querySelector<HTMLElement>('[data-test="move-to-in_progress"]');
    expect(moveToInProgress).not.toBeNull();
    moveToInProgress!.click();

    await vi.waitFor(() => {
      expect(wrapper.emitted('card-move')).toBeTruthy();
    });

    // Card should now be in In Progress column
    expect(wrapper.find('[data-test="kanban-column-in_progress"]').text()).toContain('Design UI');
    expect(wrapper.emitted('card-move')![0][0]).toEqual(expect.objectContaining({
      cardId: 101,
      fromColumn: 'todo',
      toColumn: 'in_progress',
    }));
    expect(router.visit).toHaveBeenCalledWith('/zonvoir-table/kanban/move', expect.objectContaining({
      method: 'post',
      data: {
        table: 'App\\Tables\\ProjectsTable',
        name: 'projects',
        id: 101,
        destination: 'in_progress',
      },
      preserveState: false,
      preserveScroll: true,
    }));
  });

  it('does not reload metrics automatically when autoVisit is disabled', async () => {
    const payload = createBoardPayload();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, card: { id: 101, title: 'Design UI', group: 'in_progress' } }),
    } as Response);

    const wrapper = mount(KanbanBoard, {
      attachTo: document.body,
      props: { kanban: payload, autoVisit: false },
    });

    await wrapper.get('[data-test="kanban-card-101"] [data-test="card-move-trigger"]').trigger('click');
    await nextTick();
    document.body.querySelector<HTMLElement>('[data-test="move-to-in_progress"]')!.click();

    await vi.waitFor(() => expect(wrapper.emitted('card-move')).toBeTruthy());
    expect(router.visit).not.toHaveBeenCalled();
    expect(globalThis.fetch).toHaveBeenCalled();
  });

  it('preserves loaded pages when editing and moving cards in an Inertia board', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);
    const payload = createBoardPayload();
    payload.titleColumn = {
      attribute: 'name', label: 'Title', type: 'text', sortable: false,
      toggleable: false, visible: true, alignment: 'left', meta: {}, editor: null,
    };
    const wrapper = mount(KanbanBoard, { props: { kanban: payload }, attachTo: document.body });
    const nextPage = structuredClone(payload);
    nextPage.columns[0].pagination.page = 2;
    nextPage.columns[0].cards = [{
      id: 104, title: 'Loaded card', group: 'todo', values: { name: 'Loaded card' },
      _column_editing: { name: { enabled: true, persisted: true, type: 'text', endpoint: '/edit' } },
    }, { id: 105, title: 'Another loaded card', group: 'todo' }];
    await wrapper.setProps({ kanban: nextPage });

    const loadedCard = wrapper.get('[data-test="kanban-card-104"]');
    await loadedCard.get('[data-test="editable-name"]').trigger('click');
    const input = loadedCard.get('input');
    await input.setValue('Edited card');
    await input.trigger('keydown', { key: 'Enter' });
    await vi.waitFor(() => expect(loadedCard.text()).toContain('Edited card'));

    await wrapper.vm.moveCard(104, 'in_progress');
    expect(wrapper.get('[data-test="kanban-column-in_progress"] [data-test="kanban-card-104"]').text()).toContain('Edited card');
    expect(wrapper.find('[data-test="kanban-column-todo"] [data-test="kanban-card-104"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="kanban-card-101"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="kanban-card-105"]').exists()).toBe(true);
    expect(fetch).toHaveBeenCalledWith('/edit', expect.objectContaining({ method: 'POST' }));
    expect(fetch).toHaveBeenCalledWith('/zonvoir-table/kanban/move', expect.objectContaining({ method: 'POST' }));
    expect(router.visit).not.toHaveBeenCalled();
  });

  it('reorders cards via accessible keyboard move buttons', async () => {
    const payload = createBoardPayload();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);

    const wrapper = mount(KanbanBoard, {
      attachTo: document.body,
      props: {
        kanban: payload,
      },
    });

    const card102 = wrapper.find('[data-test="kanban-card-102"]');
    const moveTrigger = card102.find('[data-test="card-move-trigger"]');
    await moveTrigger.trigger('click');
    await nextTick();

    const moveUpBtn = document.body.querySelector<HTMLElement>('[data-test="move-card-up"]');
    expect(moveUpBtn).not.toBeNull();
    moveUpBtn!.click();
    await vi.waitFor(() => expect(wrapper.emitted('card-reorder')).toBeTruthy());
    expect(wrapper.emitted('card-reorder')![0][0]).toEqual({
      column: 'todo',
      ids: [102, 101],
    });
  });

  it('displays error banner and rolls back when card move fails', async () => {
    const payload = createBoardPayload();
    vi.mocked(router.visit).mockImplementation((_url, options) => {
      const callbacks = options as {
        onError?: (errors: Record<string, string>) => void;
        onFinish?: () => void;
      };
      callbacks.onError?.({ destination: 'Cannot move card to this column' });
      callbacks.onFinish?.();
    });

    const wrapper = mount(KanbanBoard, {
      attachTo: document.body,
      props: {
        kanban: payload,
      },
    });

    const card = wrapper.find('[data-test="kanban-card-101"]');
    await card.find('[data-test="card-move-trigger"]').trigger('click');
    await nextTick();

    const moveToInProgress = document.body.querySelector<HTMLElement>('[data-test="move-to-in_progress"]');
    expect(moveToInProgress).not.toBeNull();
    moveToInProgress!.click();

    // Wait for async fetch and rejection handling
    await vi.waitFor(() => {
      expect(wrapper.find('[data-test="kanban-error-banner"]').exists()).toBe(true);
    });

    expect(wrapper.find('[data-test="kanban-error-banner"]').text()).toContain('Cannot move card to this column');

    // Card should be rolled back to todo column
    expect(wrapper.find('[data-test="kanban-column-todo"]').text()).toContain('Design UI');

    // Dismiss error
    await wrapper.find('[data-test="kanban-error-banner"] button').trigger('click');
    expect(wrapper.find('[data-test="kanban-error-banner"]').exists()).toBe(false);
  });

  it('renders accessibility regions and ARIA attributes', () => {
    const payload = createBoardPayload();
    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
      },
    });

    // Board region
    expect(wrapper.find('[role="region"][aria-label="Kanban board"]').exists()).toBe(true);

    // Columns regions
    const todoCol = wrapper.find('[data-test="kanban-column-todo"]');
    expect(todoCol.attributes('role')).toBe('region');
    expect(todoCol.attributes('aria-label')).toBe('To Do column, metric 11');

    // Cards
    const card = wrapper.find('[data-test="kanban-card-101"]');
    expect(card.attributes('role')).toBe('article');
    expect(card.attributes('aria-label')).toBe('Design UI');

    // Screen reader live status region
    const liveRegion = wrapper.find('[role="status"][aria-live="polite"]');
    expect(liveRegion.exists()).toBe(true);
  });

  it('supports custom slots: #header, #card, #empty, #footer', () => {
    const payload = createBoardPayload();
    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
      },
      slots: {
        header: '<div class="custom-header">{{ params.column.label }} Custom</div>',
        card: '<div class="custom-card">{{ params.card.title }} Custom Card</div>',
        empty: '<div class="custom-empty">Custom empty message</div>',
        footer: '<div class="custom-footer">Custom footer</div>',
      },
    });

    expect(wrapper.find('.custom-header').text()).toBe('To Do Custom');
    expect(wrapper.find('.custom-card').text()).toBe('Design UI Custom Card');
    expect(wrapper.find('.custom-empty').text()).toBe('Custom empty message');
    expect(wrapper.find('.custom-footer').text()).toBe('Custom footer');
  });

  it('supports drag-and-drop on custom card slot using onDragstart', async () => {
    const payload = createBoardPayload();
    resolveInertiaVisit();

    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
      },
      slots: {
        card: `
          <div
            class="custom-drag-card"
            :draggable="params.draggable"
            @dragstart="params.onDragstart"
          >
            {{ params.card.title }}
          </div>
        `,
      },
    });

    const customCard = wrapper.find('.custom-drag-card');
    expect(customCard.exists()).toBe(true);
    expect(customCard.attributes('draggable')).toBe('true');

    const inProgressList = wrapper.find('[data-test="kanban-column-in_progress"] [data-test="kanban-card-list"]');
    const store: Record<string, string> = {};
    const dataTransfer = {
      setData: vi.fn((format: string, data: string) => {
        store[format] = data;
      }),
      getData: vi.fn((format: string) => store[format] || ''),
      dropEffect: 'move',
      effectAllowed: 'all',
      types: ['text/plain', 'application/x-zonvoir-kanban-card'],
    };

    await customCard.trigger('dragstart', { dataTransfer });
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', '101');
    expect(dataTransfer.setData).toHaveBeenCalledWith(
      'application/x-zonvoir-kanban-card',
      expect.stringContaining('"sourceColumn":"todo"')
    );

    await inProgressList.trigger('dragover', { dataTransfer });
    await inProgressList.trigger('drop', { dataTransfer });

    expect(router.visit).toHaveBeenCalledWith('/zonvoir-table/kanban/move', expect.objectContaining({
      method: 'post',
      data: {
        table: 'App\\Tables\\ProjectsTable',
        name: 'projects',
        id: '101',
        destination: 'in_progress',
      },
    }));
  });

  it('handles drag-and-drop events on cards and columns', async () => {
    const payload = createBoardPayload();
    resolveInertiaVisit();

    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
      },
    });

    const card = wrapper.find('[data-test="kanban-card-101"]');
    const inProgressList = wrapper.find('[data-test="kanban-column-in_progress"] [data-test="kanban-card-list"]');

    const dataTransfer = {
      setData: vi.fn(),
      getData: vi.fn((format: string) => {
        if (format === 'text/plain') return '101';
        if (format === 'application/x-zonvoir-kanban-card') {
          return JSON.stringify({ id: 101, sourceColumn: 'todo' });
        }
        return '';
      }),
      dropEffect: 'move',
      effectAllowed: 'all',
      types: ['text/plain', 'application/x-zonvoir-kanban-card'],
    };

    await card.trigger('dragstart', { dataTransfer });
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', '101');

    await inProgressList.trigger('dragover', { dataTransfer });
    await inProgressList.trigger('drop', { dataTransfer });

    expect(router.visit).toHaveBeenCalledWith('/zonvoir-table/kanban/move', expect.objectContaining({
      method: 'post',
      data: {
        table: 'App\\Tables\\ProjectsTable',
        name: 'projects',
        id: '101',
        destination: 'in_progress',
      },
    }));
  });

  it('does not offer drag for immovable cards or accept a drop on a disallowed column', async () => {
    const payload = createBoardPayload();
    payload.columns[0].cards[0].allowed = { destinations: [], reorder: false };
    const wrapper = mount(KanbanBoard, { props: { kanban: payload } });
    expect(wrapper.get('[data-test="kanban-card-101"]').attributes('draggable')).toBe('false');

    const values = new Map<string, string>();
    const dataTransfer = {
      setData: (format: string, value: string) => values.set(format, value),
      getData: (format: string) => values.get(format) ?? '',
    };
    await wrapper.get('[data-test="kanban-card-102"]').trigger('dragstart', { dataTransfer });
    const target = wrapper.get('[data-test="kanban-column-done"] [data-test="kanban-card-list"]');
    await target.trigger('drop', { dataTransfer });
    expect(target.find('[data-test="kanban-card-102"]').exists()).toBe(false);
    expect(router.visit).not.toHaveBeenCalled();
  });

  it('makes the card drop zone fill the remaining column height', () => {
    const wrapper = mount(KanbanBoard, {
      props: { kanban: createBoardPayload() },
    });

    const cardList = wrapper.get(
      '[data-test="kanban-column-in_progress"] [data-test="kanban-card-list"]'
    );

    expect(cardList.classes()).toContain('flex-1');
  });

  it('does not render drag grip icons by default, saving horizontal space', () => {
    const payload = createBoardPayload();
    const wrapper = mount(KanbanBoard, {
      props: { kanban: payload },
    });

    // Column drag handle should not be rendered by default
    expect(wrapper.find('[data-test="column-drag-handle"]').exists()).toBe(false);

    // Card drag handle icon should not be rendered
    const card = wrapper.find('[data-test="kanban-card-101"]');
    expect(card.find('.cursor-grab.akar-icons\\:drag-vertical').exists()).toBe(false);
  });

  it('renders a single unified 3-dot dropdown when card has both row actions and movement options', async () => {
    const payload = createBoardPayload();
    const wrapper = mount(KanbanBoard, {
      attachTo: document.body,
      props: { kanban: payload },
    });

    const card = wrapper.find('[data-test="kanban-card-101"]');
    // Exactly one 3-dots button on the card header
    const actionButtons = card.findAll('button[aria-label="Row actions"], button[aria-label="Move card"]');
    expect(actionButtons.length).toBe(1);

    // Trigger the single dropdown
    const trigger = card.find('[data-test="card-move-trigger"]');
    expect(trigger.exists()).toBe(true);
    await trigger.trigger('click');
    await nextTick();

    // Dropdown contains row action "Edit"
    const menu = document.body;
    expect(menu.textContent).toContain('Edit');

    // And also contains Move options
    expect(menu.querySelector('[data-test="move-to-in_progress"]')).not.toBeNull();
    expect(menu.querySelector('[data-test="move-to-done"]')).not.toBeNull();
  });

  it('renders card fields using rich table column components (BadgeColumn, NumberColumn, BooleanColumn)', () => {
    const payload = createBoardPayload();
    payload.groupBy = 'stage';
    payload.columns[0].cards[0].values = {
      status: 'review',
      amount: 4500,
      is_urgent: true,
    };

    const tableDefinition = {
      name: 'projects',
      columns: [
        {
          attribute: 'status',
          label: 'Current Status',
          type: 'badge',
          sortable: true,
          toggleable: true,
          visible: true,
          alignment: 'left',
          meta: {
            colors: { review: 'purple' },
            icons: { review: 'heroicons:eye' },
          },
        },
        {
          attribute: 'amount',
          label: 'Total Budget',
          type: 'numeric',
          sortable: true,
          toggleable: true,
          visible: true,
          alignment: 'right',
          meta: {
            prefix: '$',
            suffix: ' USD',
            thousandsSeparator: ',',
          },
        },
        {
          attribute: 'is_urgent',
          label: 'Urgent',
          type: 'boolean',
          sortable: false,
          toggleable: true,
          visible: true,
          alignment: 'center',
          meta: {
            trueLabel: 'Urgent task',
            falseLabel: 'Standard',
          },
        },
      ],
      rows: [],
      pagination: {} as TableDefinition['pagination'],
      sorting: { column: null, direction: null },
      search: '',
      stickyHeader: false,
      rowSelectionKey: 'id',
      selectable: false,
      persistRowSelectionAcrossPages: false,
      meta: {},
      state: {},
      actions: [],
      exports: [],
      hasActions: false,
      hasBulkActions: false,
      hasExports: false,
      hasExportsThatLimitsToSelectedRows: false,
      emptyState: false,
      kanban: payload,
    };

    const wrapper = mount(KanbanBoard, {
      props: {
        kanban: payload,
        table: tableDefinition as TableDefinition,
      },
    });

    const card = wrapper.find('[data-test="kanban-card-101"]');

    // BadgeColumn should render badge with label, purple color, and eye icon
    const statusField = card.find('[data-test="card-meta-status"]');
    expect(statusField.exists()).toBe(true);
    expect(statusField.text()).toContain('review');

    // NumberColumn should render formatted budget with prefix and suffix
    const amountField = card.find('[data-test="card-meta-amount"]');
    expect(amountField.exists()).toBe(true);
    expect(amountField.text()).toContain('Total Budget');
    expect(amountField.text()).toContain('$4,500 USD');

    // BooleanColumn should render configured trueLabel
    const urgentField = card.find('[data-test="card-meta-is_urgent"]');
    expect(urgentField.exists()).toBe(true);
    expect(urgentField.text()).toContain('Urgent task');
  });
});
