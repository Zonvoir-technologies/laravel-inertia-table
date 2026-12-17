import { router } from '@inertiajs/vue3';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import CommonDatepicker from '../src/components/Common/CommonDatepicker.vue';
import EditableValue from '../src/components/EditableValue.vue';
import type { TableColumn, TableRow } from '../src/types/table';
import { installTableTestHooks } from './tableTestUtils';

installTableTestHooks();

const column = (editor: TableColumn['editor']): TableColumn => ({
  attribute: 'status',
  label: 'Status',
  type: 'badge',
  sortable: false,
  toggleable: true,
  visible: true,
  alignment: 'left',
  meta: {},
  editor,
});

describe('EditableValue', () => {
  it('emits custom interactions without opening the built-in editor', async () => {
    const row: TableRow = { id: 10, status: 'draft' };
    const wrapper = mount(EditableValue, {
      props: {
        column: column({ enabled: false, type: 'select', emit: 'edit-status' }),
        row,
      },
      slots: { default: 'Draft' },
    });

    await wrapper.get('[data-test="editable-status"]').trigger('click');

    expect(wrapper.emitted('interaction')).toHaveLength(1);
    expect(document.querySelector('[data-test="editable-select-popover"]')).toBeNull();
  });

  it('submits Kanban edits through Inertia and relies on refreshed page props', async () => {
    vi.mocked(router.visit).mockImplementation((_url, options) => {
      const callbacks = options as { onSuccess?: () => void; onFinish?: () => void };
      callbacks.onSuccess?.();
      callbacks.onFinish?.();
    });
    const row: TableRow = {
      id: 10,
      _primary_key: 10,
      status: 'draft',
      _column_editing: {
        status: {
          enabled: true,
          authorized: true,
          type: 'select',
          persisted: true,
          endpoint: '/zonvoir-table/columns/update',
          options: { draft: 'Draft', done: 'Done' },
        },
      },
    };
    const wrapper = mount(EditableValue, {
      props: {
        column: column(null),
        row,
        tableClass: 'App\\Tables\\TasksTable',
        tableName: 'tasks',
        source: 'kanban',
      },
      slots: { default: 'Draft' },
    });

    await wrapper.get('[data-test="editable-status"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-option-done"]')).not.toBeNull());
    const doneOption = document.querySelector<HTMLButtonElement>('[data-test="editable-option-done"]');
    expect(doneOption).not.toBeNull();
    expect(document.querySelector('[data-test="editable-select-popover"] input[type="checkbox"]')).toBeNull();
    expect(document.querySelector('[data-test="editable-option-draft"]')?.getAttribute('role')).toBe('menuitemradio');
    expect(document.querySelector('[data-test="editable-option-draft"]')?.getAttribute('aria-checked')).toBe('true');
    expect(document.querySelector('[data-test="editable-option-done"]')?.getAttribute('aria-checked')).toBe('false');
    doneOption?.click();

    expect(router.visit).toHaveBeenCalledWith('/zonvoir-table/columns/update', expect.objectContaining({
      method: 'post',
      preserveScroll: true,
      preserveState: false,
      data: expect.objectContaining({
        column: 'status',
        source: 'kanban',
        value: 'done',
      }),
    }));
    expect(wrapper.getComponent({ name: 'CommonDropdown' }).props('scrollLockSelector')).toBe('.zt-kanban-card-list');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-select-popover"]')).toBeNull());
    expect(row.status).toBe('draft');
    expect(wrapper.emitted('updated')).toBeFalsy();
  });

  it('uses JSON and emits a local update when autoVisit is disabled', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    } as Response);
    const wrapper = mount(EditableValue, {
      props: {
        column: column(null),
        row: {
          id: 10,
          status: 'draft',
          _column_editing: {
            status: {
              enabled: true,
              authorized: true,
              type: 'select',
              persisted: true,
              endpoint: '/zonvoir-table/columns/update',
              options: { draft: 'Draft', done: 'Done' },
            },
          },
        },
        tableClass: 'App\\Tables\\TasksTable',
        autoVisit: false,
      },
      slots: { default: 'Draft' },
    });

    await wrapper.get('[data-test="editable-status"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-option-done"]')).not.toBeNull());
    document.querySelector<HTMLButtonElement>('[data-test="editable-option-done"]')?.click();

    await vi.waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/zonvoir-table/columns/update',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' }),
    ));
    expect(router.visit).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(wrapper.emitted('updated')?.[0]?.[0]).toEqual({ value: 'done', previousValue: 'draft' }));
  });

  it('emits validation errors returned by an Inertia Kanban update', async () => {
    vi.mocked(router.visit).mockImplementation((_url, options) => {
      const callbacks = options as {
        onError?: (errors: Record<string, string>) => void;
        onFinish?: () => void;
      };
      callbacks.onError?.({ value: 'The selected Status is invalid.' });
      callbacks.onFinish?.();
    });
    const wrapper = mount(EditableValue, {
      props: {
        column: column(null),
        row: {
          id: 10,
          status: 'draft',
          _column_editing: {
            status: {
              enabled: true,
              authorized: true,
              type: 'select',
              persisted: true,
              endpoint: '/zonvoir-table/columns/update',
              options: { draft: 'Draft', done: 'Done' },
            },
          },
        },
        tableClass: 'App\\Tables\\TasksTable',
        source: 'kanban',
      },
      slots: { default: 'Draft' },
      attachTo: document.body,
    });

    await wrapper.get('[data-test="editable-status"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-option-done"]')).not.toBeNull());
    document.querySelector<HTMLButtonElement>('[data-test="editable-option-done"]')?.click();

    await vi.waitFor(() => expect(wrapper.emitted('error')?.[0]?.[0]).toBe('The selected Status is invalid.'));
    expect(document.querySelector('[data-test="editable-select-popover"]')).not.toBeNull();
    expect(wrapper.emitted('updated')).toBeFalsy();
  });

  it('closes a single-select without requesting an update when its current value is chosen', async () => {
    const wrapper = mount(EditableValue, {
      props: {
        column: {
          ...column(null),
          meta: { colors: { draft: 'amber', done: 'green' } },
        },
        row: {
          id: 10,
          status: 'draft',
          _column_editing: {
            status: {
              enabled: true,
              authorized: true,
              type: 'select',
              persisted: true,
              endpoint: '/zonvoir-table/columns/update',
              options: { draft: 'Draft label', done: 'Done label' },
            },
          },
        },
        tableClass: 'App\\Tables\\TasksTable',
        source: 'kanban',
      },
      slots: { default: 'Draft' },
      attachTo: document.body,
    });

    await wrapper.get('[data-test="editable-status"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-option-draft"]')).not.toBeNull());
    expect(document.querySelector('[data-test="editable-option-draft"]')?.textContent).toContain('Draft label');
    document.querySelector<HTMLButtonElement>('[data-test="editable-option-draft"]')?.click();

    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-select-popover"]')).toBeNull());
    expect(router.visit).not.toHaveBeenCalled();
    expect(wrapper.emitted('updated')).toBeFalsy();
  });

  it('submits table-cell edits through Inertia and emits validation errors', async () => {
    vi.mocked(router.visit).mockImplementation((_url, options) => {
      const callbacks = options as {
        onError?: (errors: Record<string, string>) => void;
        onFinish?: () => void;
      };
      callbacks.onError?.({ first_name: 'The Name field must not be greater than 1 character.' });
      callbacks.onFinish?.();
    });
    const nameColumn: TableColumn = {
      ...column(null),
      attribute: 'first_name',
      label: 'Name',
      type: 'text',
    };
    const row: TableRow = {
      id: 10,
      first_name: 'A',
      _column_editing: {
        first_name: {
          enabled: true,
          authorized: true,
          type: 'text',
          persisted: true,
          endpoint: '/zonvoir-table/columns/update',
        },
      },
    };
    const wrapper = mount(EditableValue, {
      props: { column: nameColumn, row, tableClass: 'App\\Tables\\UsersTable' },
      slots: { default: 'A' },
      attachTo: document.body,
    });

    await wrapper.get('[data-test="editable-first_name"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-input"]')).not.toBeNull());
    const input = document.querySelector<HTMLInputElement>('[data-test="editable-input"]')!;
    expect(input.classList.contains('border-b')).toBe(false);
    expect(input.classList.contains('w-auto')).toBe(true);
    expect(input.classList.contains('[line-height:inherit]')).toBe(true);
    expect(input.getAttribute('size')).toBe('1');
    expect(input.selectionStart).toBe(1);
    expect(input.selectionEnd).toBe(1);
    input.value = 'AB';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    await vi.waitFor(() => expect(wrapper.emitted('error')?.[0]?.[0]).toBe('The Name field must not be greater than 1 character.'));
    expect(router.visit).toHaveBeenCalledWith('/zonvoir-table/columns/update', expect.objectContaining({
      method: 'post',
      preserveScroll: true,
      preserveState: false,
      data: expect.objectContaining({
        column: 'first_name',
        source: 'table',
        value: 'AB',
      }),
    }));
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.classList.contains('ring-red-500')).toBe(true);
    expect(document.querySelector('[data-test="editable-error"]')).toBeNull();
    expect(document.querySelector('[data-test="editable-input-popover"]')).toBeNull();
    expect(document.querySelector('[data-test="editable-save"]')).toBeNull();
    expect(wrapper.emitted('error')?.[0]?.[0]).toBe('The Name field must not be greater than 1 character.');
    expect(row.first_name).toBe('A');
  });

  it('cancels text editing with Escape and preserves the original value', async () => {
    const row: TableRow = {
      id: 10,
      name: 'Original',
      _column_editing: {
        name: {
          enabled: true,
          authorized: true,
          type: 'text',
          persisted: true,
          endpoint: '/zonvoir-table/columns/update',
        },
      },
    };
    const wrapper = mount(EditableValue, {
      props: {
        column: { ...column(null), attribute: 'name', label: 'Name', type: 'text' },
        row,
        tableClass: 'App\\Tables\\TasksTable',
      },
      slots: { default: 'Original' },
      attachTo: document.body,
    });

    await wrapper.get('[data-test="editable-name"]').trigger('click');
    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-input"]')).not.toBeNull());
    const input = document.querySelector<HTMLInputElement>('[data-test="editable-input"]')!;
    input.value = 'Changed draft';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    await vi.waitFor(() => expect(document.querySelector('[data-test="editable-input"]')).toBeNull());
    expect(router.visit).not.toHaveBeenCalled();
    expect(row.name).toBe('Original');
    expect(wrapper.emitted('updated')).toBeFalsy();
  });

  it('emits a generic error when an Inertia update finishes without succeeding', async () => {
    vi.mocked(router.visit).mockImplementation((_url, options) => {
      const callbacks = options as { onFinish?: () => void };
      callbacks.onFinish?.();
    });
    const wrapper = mount(EditableValue, {
      props: {
        column: { ...column(null), attribute: 'name', label: 'Name', type: 'text' },
        row: {
          id: 10,
          name: 'A',
          _column_editing: {
            name: {
              enabled: true,
              authorized: true,
              type: 'text',
              persisted: true,
              endpoint: '/zonvoir-table/columns/update',
            },
          },
        },
        tableClass: 'App\\Tables\\TasksTable',
      },
      slots: { default: 'A' },
      attachTo: document.body,
    });

    await wrapper.get('[data-test="editable-name"]').trigger('click');
    const input = wrapper.get<HTMLInputElement>('[data-test="editable-input"]');
    await input.setValue('AB');
    await input.trigger('keydown', { key: 'Enter' });

    await vi.waitFor(() => expect(wrapper.emitted('error')?.[0]?.[0]).toBe('Unable to update this value.'));
    expect(wrapper.find('[data-test="editable-error"]').exists()).toBe(false);
  });

  it('keeps unauthorized fields read-only and lets their events bubble', async () => {
    const onClick = vi.fn();
    const onPointerdown = vi.fn();
    const onKeydown = vi.fn();
    const wrapper = mount(EditableValue, {
      props: {
        column: column({ enabled: true, authorized: false, type: 'select' }),
        row: { id: 10, status: 'draft' },
      },
      slots: { default: 'Draft' },
      attachTo: document.body,
    });

    expect(wrapper.find('[data-test="editable-status"]').exists()).toBe(false);
    expect(wrapper.text()).toContain('Draft');
    const parent = wrapper.element.parentElement!;
    parent.addEventListener('click', onClick);
    parent.addEventListener('pointerdown', onPointerdown);
    parent.addEventListener('keydown', onKeydown);
    await wrapper.trigger('click');
    await wrapper.trigger('pointerdown');
    await wrapper.trigger('keydown', { key: 'Enter' });
    expect(onClick).toHaveBeenCalledOnce();
    expect(onPointerdown).toHaveBeenCalledOnce();
    expect(onKeydown).toHaveBeenCalledOnce();
  });

  it.each([
    ['date', '2026-11-19T00:00:00.000000Z', '2026-11-19', '2026-11-19'],
    ['datetime-local', '2026-11-19T14:35:42.000000Z', '2026-11-19T14:35', '2026-11-19 14:35:00'],
  ] as const)('normalizes Laravel date values for the %s editor and skips unchanged saves', async (type, value, expected, unchanged) => {
    const dateColumn: TableColumn = {
      ...column(null),
      attribute: 'hired_at',
      label: 'Joining Date',
      type: type === 'date' ? 'date' : 'date-time',
    };
    const wrapper = mount(EditableValue, {
      props: {
        column: dateColumn,
        row: {
          id: 10,
          hired_at: value,
          _column_editing: {
            hired_at: {
              enabled: true,
              authorized: true,
              persisted: true,
              endpoint: '/zonvoir-table/columns/update',
              type,
            },
          },
        },
        tableClass: 'App\\Tables\\EmployeesTable',
      },
      slots: { default: value },
    });

    const picker = wrapper.getComponent(CommonDatepicker);
    expect(picker.props('modelValue')).toBe(expected);
    await wrapper.get('[data-test="editable-hired_at"]').trigger('click');

    expect(wrapper.findAll('[data-test="editable-hired_at"]')).toHaveLength(1);
    expect(wrapper.findComponent({ name: 'CommonDropdown' }).exists()).toBe(false);
    picker.vm.$emit('change', unchanged);
    expect(router.visit).not.toHaveBeenCalled();
  });

  it('calculates a compact dropdown width for badge options and respects custom width', () => {
    const compactWrapper = mount(EditableValue, {
      props: {
        column: column(null),
        row: {
          id: 1,
          status: 'active',
          _column_editing: {
            status: {
              enabled: true,
              persisted: true,
              endpoint: '/update',
              type: 'select',
              options: { active: 'Active', inactive: 'Inactive' },
            },
          },
        },
      },
      slots: { default: 'Active' },
    });

    expect(compactWrapper.getComponent({ name: 'CommonDropdown' }).props('width')).toBe(130);

    const customWrapper = mount(EditableValue, {
      props: {
        column: column(null),
        row: {
          id: 1,
          status: 'active',
          _column_editing: {
            status: {
              enabled: true,
              persisted: true,
              endpoint: '/update',
              type: 'select',
              width: 175,
              options: { active: 'Active', inactive: 'Inactive' },
            },
          },
        },
      },
      slots: { default: 'Active' },
    });

    expect(customWrapper.getComponent({ name: 'CommonDropdown' }).props('width')).toBe(175);
  });
});
