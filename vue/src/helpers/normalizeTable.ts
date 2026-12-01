import type {
  KanbanPayload,
  PaginatedResults,
  TableAction,
  TableDefinition,
  TableColumn,
  TableEmptyState,
  TableFilter,
  TableFilterLayout,
  TableMetaValue,
  TablePagination,
  TableResource,
  TableRow,
  TableSorting,
  TableViewsConfig
} from '../types/table';

const DEFAULT_PER_PAGE: number = 15;

function isPlainRecord(
  value: TableMetaValue | TableEmptyState | TableAction | string | boolean | null | undefined
): value is Record<string, TableMetaValue> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
}

function normalizeEmptyState<T extends TableRow>(resource: TableResource<T>): false | TableEmptyState {
  const emptyState: TableEmptyState | string | boolean | null | undefined = resource.emptyState;

  if (typeof emptyState === 'string') {
    return { message: emptyState };
  }

  if (isPlainRecord(emptyState)) {
    const action = isPlainRecord(emptyState.action) ? (emptyState.action as TableAction) : null;

    return {
      title: typeof emptyState.title === 'string' ? emptyState.title : null,
      message: typeof emptyState.message === 'string' ? emptyState.message : null,
      icon: typeof emptyState.icon === 'string' ? emptyState.icon : null,
      action
    };
  }

  return false;
}

function normalizeKanbanEmptyState(emptyState: KanbanPayload['emptyState']): false | TableEmptyState {
  if (isPlainRecord(emptyState)) {
    const action = isPlainRecord(emptyState.action) ? (emptyState.action as TableAction) : null;

    return {
      title: typeof emptyState.title === 'string' ? emptyState.title : null,
      message: typeof emptyState.message === 'string' ? emptyState.message : null,
      icon: typeof emptyState.icon === 'string' ? emptyState.icon : null,
      action
    };
  }

  return false;
}

function isPaginatedResults<T extends TableRow>(
  results: TableResource<T>['results']
): results is PaginatedResults<T> {
  return Boolean(results && !Array.isArray(results) && Array.isArray(results.data));
}

function normalizeColumn(column: Partial<TableColumn>, index: number): TableColumn {
  const attribute: string = String(
    column.attribute ?? column.key ?? column.name ?? `column_${index + 1}`
  );
  const visibleByDefault: boolean | undefined =
    typeof column.visibleByDefault === 'boolean' ? column.visibleByDefault : undefined;

  return {
    ...column,
    attribute,
    label: String(column.label ?? column.header ?? attribute),
    sortable: Boolean(column.sortable),
    toggleable: column.toggleable ?? true,
    visible: column.visible ?? visibleByDefault ?? true,
    alignment: column.alignment ?? 'left',
    meta: { ...(column.meta ?? {}) }
  };
}

function normalizeRows<T extends TableRow>(resource: TableResource<T>): T[] {
  if (Array.isArray(resource.rows)) {
    return [...resource.rows];
  }

  if (Array.isArray(resource.results)) {
    return [...resource.results];
  }

  if (isPaginatedResults(resource.results)) {
    return [...resource.results.data];
  }

  return [];
}

function normalizePagination<T extends TableRow>(
  resource: TableResource<T>
): TablePagination {
  const results: PaginatedResults<T> | undefined = isPaginatedResults(resource.results) ? resource.results : undefined;
  const configuredPagination: Partial<TablePagination> =
    typeof resource.pagination === 'object' ? resource.pagination : {};
  const perPage: number =
    resource.state?.perPage ?? results?.per_page ?? resource.defaultPerPage ?? DEFAULT_PER_PAGE;

  return {
    enabled: Boolean(resource.pagination ?? results),
    type: configuredPagination.type ?? resource.paginationType ?? 'full',
    perPage,
    defaultPerPage:
      configuredPagination.defaultPerPage ?? resource.defaultPerPage ?? perPage,
    perPageOptions: [
      ...(configuredPagination.perPageOptions ?? resource.perPageOptions ?? [10, 15, 25, 50])
    ],
    currentPage:
      configuredPagination.currentPage ?? resource.state?.page ?? results?.current_page ?? 1,
    from: configuredPagination.from ?? results?.from ?? null,
    to: configuredPagination.to ?? results?.to ?? null,
    total: configuredPagination.total ?? results?.total ?? null,
    lastPage: configuredPagination.lastPage ?? results?.last_page ?? null,
    links: [...(configuredPagination.links ?? results?.links ?? [])],
    nextPageUrl:
      configuredPagination.nextPageUrl ?? results?.next_page_url ?? null,
    previousPageUrl:
      configuredPagination.previousPageUrl ?? results?.prev_page_url ?? null,
    nextCursor: configuredPagination.nextCursor ?? results?.next_cursor ?? null,
    previousCursor: configuredPagination.previousCursor ?? results?.prev_cursor ?? null,
    firstPageUrl: configuredPagination.firstPageUrl ?? results?.first_page_url ?? null,
    lastPageUrl: configuredPagination.lastPageUrl ?? results?.last_page_url ?? null
  };
}

function normalizeSorting(resource: TableResource): TableSorting {
  return {
    column: resource.state?.sort ?? null,
    direction:
      resource.state?.direction === 'asc' || resource.state?.direction === 'desc'
        ? resource.state.direction
        : null
  };
}

function normalizeViews(resource: TableResource): TableViewsConfig {
  if (resource.views && typeof resource.views === 'object') {
    const available = Array.isArray(resource.views.available) && resource.views.available.length > 0
      ? [...resource.views.available]
      : ['table'];
    const defaultView = typeof resource.views.default === 'string' ? resource.views.default : (available[0] ?? 'table');
    const active = typeof resource.views.active === 'string' ? resource.views.active : defaultView;
    return { available, active, default: defaultView };
  }

  if (resource.kanban) {
    return { available: ['kanban'], active: 'kanban', default: 'kanban' };
  }

  return { available: ['table'], active: 'table', default: 'table' };
}

function normalizeKanban(resource: TableResource): KanbanPayload | undefined {
  if (!resource.kanban || typeof resource.kanban !== 'object') {
    return undefined;
  }

  const k = resource.kanban;
  return {
    ...k,
    table: String(k.table ?? ''),
    name: k.name !== undefined ? (k.name === null ? null : String(k.name)) : null,
    groupBy: String(k.groupBy ?? ''),
    capabilities: {
      move: Boolean(k.capabilities?.move),
      reorderCards: Boolean(k.capabilities?.reorderCards),
      reorderColumns: Boolean(k.capabilities?.reorderColumns),
    },
    state: {
      columns: { ...(k.state?.columns ?? {}) },
    },
    queryString: {
      view: String(k.queryString?.view ?? (resource.name ? `${resource.name}[view]` : 'view')),
      columns: String(k.queryString?.columns ?? (resource.name ? `${resource.name}[kanban][columns]` : 'kanban[columns]')),
    },
    endpoints: {
      move: String(k.endpoints?.move ?? '/zonvoir-table/kanban/move'),
      reorder: String(k.endpoints?.reorder ?? '/zonvoir-table/kanban/reorder'),
    },
    emptyState: normalizeKanbanEmptyState(k.emptyState),
    paginationMode: k.paginationMode === 'load-more' ? 'load-more' : 'infinite',
    columns: Array.isArray(k.columns)
      ? k.columns.map((col) => ({
          ...col,
          key: String(col.key ?? ''),
          value: col.value ?? null,
          label: String(col.label ?? col.key ?? ''),
          meta: { ...(col.meta ?? {}) },
          cards: Array.isArray(col.cards) ? [...col.cards] : [],
          metric: Number(col.metric ?? col.count ?? col.cards?.length ?? 0),
          pagination: {
            page: Number(col.pagination?.page ?? 1),
            perPage: Number(col.pagination?.perPage ?? 25),
            lastPage: Number(col.pagination?.lastPage ?? 1),
            hasMore: Boolean(col.pagination?.hasMore),
          },
        }))
      : [],
  };
}

export function normalizeTable<T extends TableRow = TableRow>(
  resource: TableResource<T> = {}
): TableDefinition<T> {
  const columns: TableColumn[] = (resource.columns ?? []).map((column: Partial<TableColumn>, index: number): TableColumn => normalizeColumn(column, index));
  const state: TableDefinition<T>['state'] = { ...(resource.state ?? {}) };
  const hasBulkActions: boolean = Boolean(resource.hasBulkActions ?? resource.actions?.some((action): boolean => Boolean(action.bulk)));
  const hasSelectedRowExports: boolean = Boolean(
    resource.hasExportsThatLimitsToSelectedRows ?? resource.exports?.some((exportAction): boolean => Boolean(exportAction.limitToSelectedRows))
  );

  const hasFilters: boolean = Boolean(
    resource.hasFilters ??
    resource.filters?.length
  );
  const filters: TableFilter[] = resource.filters ?? [];
  const filterLayout: TableFilterLayout = resource.filterLayout ?? 'drawer';
  const reorderable: boolean = Boolean(
    resource.reorderable ??
    resource.meta?.reorderable
  );

  return {
    ...resource,
    name: resource.name ?? '',
    columns,
    rows: normalizeRows(resource),
    pagination: normalizePagination(resource),
    sorting: normalizeSorting(resource),
    search: state.search ?? '',
    stickyHeader: Boolean(resource.stickyHeader ?? resource.meta?.stickyHeader),
    rowSelectionKey: Object.prototype.hasOwnProperty.call(resource, 'rowSelectionKey')
      ? (typeof resource.rowSelectionKey === 'string' ? resource.rowSelectionKey : null)
      : 'id',
    selectable: resource.selectable ?? true,
    persistRowSelectionAcrossPages: Boolean(resource.persistRowSelectionAcrossPages),
    meta: { ...(resource.meta ?? {}) },
    state,
    actions: [...(resource.actions ?? [])],
    exports: [...(resource.exports ?? [])],
    hasActions: Boolean(resource.hasActions ?? resource.actions?.length),
    hasBulkActions,
    hasExports: Boolean(resource.hasExports ?? resource.exports?.length),
    hasExportsThatLimitsToSelectedRows: hasSelectedRowExports,
    emptyState: normalizeEmptyState(resource),
    hasFilters,
    filterLayout,
    filters,
    reorderable,
    views: normalizeViews(resource),
    kanban: normalizeKanban(resource)
  };
}
