export type TableRowKey = string | number;
export type TableMetaPrimitive = string | number | boolean | null | undefined;
export type TableMetaRecord = Record<string, TableMetaPrimitive | TableMetaPrimitive[] | Record<string, TableMetaPrimitive>>;
export type TableMetaValue = TableMetaPrimitive | TableMetaPrimitive[] | TableMetaRecord;
export type TableCellValue = TableMetaValue | Date;
export type TableMeta = Record<string, TableMetaValue>;

export type ColumnEditorOption = {
  value: TableMetaPrimitive;
  label: string;
};

export type ColumnEditor = {
  enabled: boolean;
  authorized?: boolean;
  type: 'text' | 'textarea' | 'number' | 'boolean' | 'select' | 'date' | 'datetime-local' | 'image-url' | string;
  options?: ColumnEditorOption[] | Record<string, TableMetaPrimitive> | TableMetaPrimitive[];
  persisted?: boolean;
  endpoint?: string;
  emit?: string | null;
  width?: number;
};

export type ImageSize = 'small' | 'medium' | 'large' | 'extra-large';

export type ImagePosition = 'start' | 'end';

export type ImageConfig = {
  url: string | null;
  urls: string[];
  icon: string | null;
  size: ImageSize;
  width: number | null;
  height: number | null;
  rounded: boolean;
  position: ImagePosition;
  class: string;
  alt: string;
  title: string;
  limit: number | null;
}


export type TableUrl = {
  url: string | null;
  target?: string | null;
  preserveScroll?: boolean;
  preserveState?: boolean;
  download?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  modal?: boolean;
  prefetch?: { strategy: string; cacheFor?: number | null } | null;
  method?: 'get' | 'post' | 'put' | 'patch' | 'delete';
}

export type TableUrlValue = string | TableUrl | null;

export type TableExport = {
  key: string;
  label: string;
  endpoint?: string | null;
  authorized?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  queued?: boolean;
  limitToFilteredRows?: boolean;
  limitToSelectedRows?: boolean;
  asDownload?: boolean;
  meta?: Record<string, unknown>;
  data?: Record<string, unknown>;
  [key: string]: unknown;
}

export type TableAction = {
  key: string;
  label: string;
  type: 'link' | 'action' | 'custom' | string;
  url?: TableUrl | null;
  endpoint?: string | null;
  bulk?: boolean;
  onlyBulk?: boolean;
  authorized?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  confirm?: boolean | { title?: string | null; message?: string | null; confirmButton?: string | null; cancelButton?: string | null };
  icon?: string | null;
  tooltip?: string | null;
  showLabel?: boolean;
  variant?: string | null | ButtonVariants;
  variantColor?: string | null;
  class?: string | null;
  meta?: TableMeta;
  data?: TableMeta;
  [key: string]: TableMetaValue | TableUrl | ButtonVariants | TableMeta | undefined;
}

export type TableEmptyState = {
  title?: string | null;
  message?: string | null;
  icon?: string | null;
  action?: TableAction | null;
}

export type TableErrorRetryAction = {
  label?: string | null;
  icon?: string | null;
}

export type TableErrorState = {
  title?: string | null;
  message?: string | null;
  icon?: string | null;
  retry?: boolean | TableErrorRetryAction;
  action?: TableAction | null;
}

export type TableRow = {
  id?: TableRowKey | null;
  _primary_key?: TableRowKey | null;
  _edit_key?: TableRowKey | null;
  _url?: TableUrlValue;
  _column_urls?: Record<string, TableUrlValue>;
  _column_images?: Record<string, ImageConfig>;
  _column_editing?: Record<string, ColumnEditor>;
  _actions?: TableAction[] | string | null;
  _selectable?: boolean;
  [key: string]: TableCellValue | TableUrlValue | Record<string, TableUrlValue> | Record<string, ImageConfig> | Record<string, ColumnEditor> | TableAction[];
}

export type TableColumn = {
  attribute: string;
  label: string;
  key?: string;
  name?: string;
  header?: string;
  type?: string;
  sortable: boolean;
  toggleable: boolean;
  visible: boolean;
  visibleByDefault?: boolean;
  sticky?: boolean;
  stickable?: boolean;
  alignment: 'left' | 'center' | 'right' | string;
  width?: string | number | null;
  minWidth?: string | number | null;
  maxWidth?: string | number | null;
  headerClass?: string | null;
  cellClass?: string | null;
  tooltip?: string | null;
  defaultValue?: TableCellValue;
  meta: TableMeta;
  editor?: ColumnEditor | null;
  [key: string]: TableCellValue | TableMeta | ColumnEditor | undefined | null;
}

export type PaginationType = 'full' | 'simple' | 'cursor' | 'standard';

export type PaginatorLink = {
  url: string | null;
  label: string;
  page?: number | null;
  active: boolean;
}

export type PaginatedResults<T extends TableRow = TableRow> ={
  data: T[];
  path?: string;
  per_page?: number;
  next_page_url?: string | null;
  prev_page_url?: string | null;
  on_first_page?: boolean;
  on_last_page?: boolean;
  current_page?: number;
  first_page_url?: string;
  from?: number | null;
  last_page?: number;
  last_page_url?: string;
  links?: PaginatorLink[];
  to?: number | null;
  total?: number;
  current_page_url?: string;
  next_cursor?: string | null;
  prev_cursor?: string | null;
  [key: string]: TableMetaValue | T[] | PaginatorLink[];
}

export type TablePagination = {
  enabled: boolean;
  type: PaginationType;
  perPage: number;
  defaultPerPage: number;
  perPageOptions: number[];
  currentPage: number;
  from: number | null;
  to: number | null;
  total: number | null;
  lastPage: number | null;
  links: PaginatorLink[];
  nextPageUrl: string | null;
  previousPageUrl: string | null;
  nextCursor: string | null;
  previousCursor: string | null;
  firstPageUrl: string | null;
  lastPageUrl: string | null;
}

export type TableSorting = {
  column: string | null;
  direction: 'asc' | 'desc' | null;
}

export type TableFilterLayout = 'drawer' | 'header' | string;

export type TableFilterValue = TableMetaValue;

export type TableFiltersState = Record<string, TableFilterValue>;

export type TableFilterOption = {
  label: string;
  value: TableMetaPrimitive;
  [key: string]: TableMetaValue;
};

export type TableFilterType =
  | 'select'
  | 'multiselect'
  | 'text'
  | 'boolean'
  | 'date'
  | 'daterange'
  | 'number'
  | string;

export type TableFilterComparator = {
  key: string;
  label: string;
  minValues?: number;
  maxValues?: number | null;
  symbol?: string;
  value?: TableFilterValue;
  [key: string]: TableMetaValue;
};

export type TableFilter = {
  key?: string;
  name?: string;
  attribute?: string;
  label?: string;
  type?: TableFilterType;
  value?: TableFilterValue;
  defaultValue?: TableFilterValue;
  options?: TableFilterOption[] | Record<string, TableMetaPrimitive> | Array<string | number>;
  comparators?: TableFilterComparator[];
  placeholder?: string | null;
  searchable?: boolean;
  authorized?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  meta?: TableMeta;
  data?: TableMeta;
};

export type TableFiltersPayload = TableFiltersState | TableFilter[];

export type TableState = {
  page?: number;
  perPage?: number;
  cursor?: string | null;
  search?: string | null;
  sort?: string | null;
  direction?: 'asc' | 'desc' | string | null;
  columns?: Record<string, boolean> | string[];
  sticky?: string[];
  filters?: TableFiltersState;
  [key: string]: TableMetaValue | Record<string, boolean> | string[] | TableFiltersState | undefined;
}

export type TableViewMode = 'table' | 'kanban' | string;

export type TableViewsConfig = {
  available: string[];
  active: string;
  default: string;
};

export type KanbanCardAllowed = {
  destinations: string[];
  reorder: boolean;
};

export type KanbanCardPayload = {
  id: string | number;
  _edit_key?: TableRowKey | null;
  title?: string | null;
  description?: string | null;
  avatar?: string | null;
  _url?: TableUrlValue;
  _column_images?: Record<string, ImageConfig>;
  _column_editing?: Record<string, ColumnEditor>;
  values?: Record<string, TableCellValue>;
  group: string | number | boolean | null;
  order?: number | null;
  allowed?: KanbanCardAllowed;
  actions?: TableAction[];
};

export type CellUpdatedPayload<T extends TableRow = TableRow> = {
  row: T;
  column: TableColumn;
  value: TableCellValue;
  previousValue: TableCellValue;
};

export type CardColumnUpdatedPayload = {
  card: KanbanCardPayload;
  column: TableColumn;
  value: TableCellValue;
  previousValue: TableCellValue;
  image?: ImageConfig | null;
};

export type KanbanCardClickPayload = {
  row: KanbanCardPayload;
  cardId: string | number;
  columnId: string;
  url: TableUrlValue;
  event: MouseEvent | KeyboardEvent;
};

export type KanbanCardColumnClickPayload = {
  name: string;
  row: KanbanCardPayload;
  cardId: string | number;
  columnId: string;
  attribute: string;
  value: TableCellValue;
  column: TableColumn;
  event: MouseEvent | KeyboardEvent;
};

export type KanbanColumnPagination = {
  page: number;
  perPage: number;
  lastPage: number;
  hasMore: boolean;
};

export type KanbanPaginationMode = 'infinite' | 'load-more';

export type KanbanColumnPayload = {
  key: string;
  value: string | number | boolean | null;
  label: string;
  meta?: TableMeta;
  cards: KanbanCardPayload[];
  metric: number;
  count?: number;
  pagination: KanbanColumnPagination;
};

export type KanbanCapabilities = {
  move: boolean;
  reorderCards: boolean;
  reorderColumns: boolean;
};

export type KanbanPayload = {
  table: string;
  name: string | null;
  groupBy: string;
  displayAttributes?: {
    title?: string | null;
    description?: string | null;
    avatar?: string | null;
  };
  capabilities: KanbanCapabilities;
  state: {
    columns: Record<string, number>;
  };
  queryString: {
    view: string;
    columns: string;
  };
  endpoints: {
    move: string;
    reorder: string;
  };
  emptyState?: false | TableEmptyState;
  paginationMode?: KanbanPaginationMode;
  columns: KanbanColumnPayload[];
  cardColumns?: TableColumn[];
  titleColumn?: TableColumn | null;
  descriptionColumn?: TableColumn | null;
  avatarColumn?: TableColumn | null;
  title?: string;
  description?: string;
  avatar?: string;
};

export type TableResource<T extends TableRow = TableRow> = {
  name?: string;
  columns?: Array<Partial<TableColumn>>;
  rows?: T[];
  results?: PaginatedResults<T> | T[];
  state?: TableState;
  pagination?: boolean | Partial<TablePagination>;
  paginationType?: PaginationType;
  perPageOptions?: number[];
  defaultPerPage?: number;
  stickyHeader?: boolean;
  rowSelectionKey?: string | null;
  selectable?: boolean;
  persistRowSelectionAcrossPages?: boolean;
  meta?: TableMeta;
  actions?: TableAction[];
  exports?: TableExport[];
  hasActions?: boolean;
  hasBulkActions?: boolean;
  hasExports?: boolean;
  hasExportsThatLimitsToSelectedRows?: boolean;
  emptyState?: string | false | null | TableEmptyState;
  hasFilters?: boolean;
  filterLayout?: TableFilterLayout;
  filters?: TableFilter[];
  reorderable?: boolean;
  views?: TableViewsConfig;
  kanban?: KanbanPayload;
  [key: string]: TableMetaValue | Array<Partial<TableColumn>> | TableRow[] | PaginatedResults<T> | T[] | TableState | boolean | Partial<TablePagination> | PaginationType | TableAction[] | TableExport[] | TableEmptyState | TableFilterLayout | TableFilter[] | TableViewsConfig | KanbanPayload | undefined;
}

export type TableDefinition<T extends TableRow = TableRow> = {
  name: string;
  columns: TableColumn[];
  rows: T[];
  pagination: TablePagination;
  sorting: TableSorting;
  search: string;
  stickyHeader: boolean;
  rowSelectionKey: string | null;
  selectable: boolean;
  persistRowSelectionAcrossPages: boolean;
  meta: TableMeta;
  state: TableState;
  actions: TableAction[];
  exports: TableExport[];
  hasActions: boolean;
  hasBulkActions: boolean;
  hasExports: boolean;
  hasExportsThatLimitsToSelectedRows: boolean;
  emptyState: false | TableEmptyState;
  hasFilters?: boolean;
  filterLayout?: TableFilterLayout;
  filters?: TableFilter[];
  reorderable?: boolean;
  views?: TableViewsConfig;
  kanban?: KanbanPayload;
  [key: string]: unknown;
}

export type ButtonVariants = 'solid' | 'outline' | 'ghost' | 'link';
