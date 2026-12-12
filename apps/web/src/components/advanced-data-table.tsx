import { useState, useMemo, useCallback, useEffect, useRef, type ReactNode } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
  type VisibilityState,
} from "@tanstack/react-table";


 
interface AdvancedDataTableProps<T = any> {
  columns: ColumnDef<T>[];
  data: T[];
  isLoading?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  pageSize?: number;
  pageSizeOptions?: number[];
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  onRowClick?: (row: T) => void;
  enableSelection?: boolean;
  onSelectionChange?: (selected: T[]) => void;
  exportable?: boolean;
  onExport?: () => void;
  exportFilename?: string;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  totalCount?: number;
  editable?: boolean;
  onCellEdit?: (rowIndex: number, columnId: string, value: string) => void;
}

 
export function AdvancedDataTable<T = any>({
  columns,
  data,
  isLoading,
  searchable = true,
  searchPlaceholder = "Search...",
  pageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  emptyTitle = "No data",
  emptyDescription,
  emptyAction,
  onRowClick,
  enableSelection = false,
  onSelectionChange,
  exportable = false,
  onExport,
  exportFilename,
  title,
  subtitle,
  actions,
  totalCount,
  editable = false,
  onCellEdit,
}: AdvancedDataTableProps<T>) {
  const [editingCell, setEditingCell] = useState<{ row: number; col: string } | null>(null);
  const [editValue, setEditValue] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [rowSelection, setRowSelection] = useState({});
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const columnMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (columnMenuRef.current && !columnMenuRef.current.contains(e.target as Node)) {
        setShowColumnMenu(false);
      }
    }
    if (showColumnMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showColumnMenu]);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      rowSelection,
      pagination,
      columnVisibility,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: enableSelection,
  });

  const selectedRows = useMemo(() => {
    return table.getSelectedRowModel().flatRows.map((r) => r.original);
  }, [rowSelection, data]);

  const handleRowClick = useCallback(
    (row: T) => {
      if (onRowClick) onRowClick(row);
    },
    [onRowClick],
  );

  const exportCSV = useCallback(() => {
    const visibleCols = table.getVisibleFlatColumns().filter((c) => c.getCanSort());
    const headers = visibleCols.map((c) => {
      const header = c.columnDef.header;
      if (typeof header === "string") return header;
      if (typeof header === "function") {
        const rendered = (header as () => ReactNode)();
        return rendered?.toString() || c.id;
      }
      return c.id;
    });

    const rows = table.getFilteredRowModel().rows;
    const csvRows = [headers.map(escapeCSV).join(",")];

    for (const row of rows) {
      const values = visibleCols.map((col) => {
        const value = row.getValue(col.id);
        if (value == null) return "";
        if (typeof value === "object") return JSON.stringify(value);
        return String(value);
      });
      csvRows.push(values.map(escapeCSV).join(","));
    }

    const blob = new Blob(["\uFEFF" + csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFilename || `${title || "export"}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [table, exportFilename, title]);

  if (isLoading) {
    return (
      <div className="card overflow-hidden">
        {title && (
          <div className="px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
            <div className="h-5 w-48 rounded-lg animate-pulse" style={{ backgroundColor: "var(--color-surface-hover)" }} />
            {subtitle && <div className="h-4 w-32 rounded-lg animate-pulse mt-2" style={{ backgroundColor: "var(--color-surface)" }} />}
          </div>
        )}
        <div className="p-5 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-4 items-center">
              <div className="h-4 flex-1 rounded-md animate-pulse" style={{ backgroundColor: "var(--color-surface-hover)" }} />
              <div className="h-4 w-24 rounded-md animate-pulse" style={{ backgroundColor: "var(--color-surface-hover)" }} />
              <div className="h-4 w-20 rounded-md animate-pulse" style={{ backgroundColor: "var(--color-surface-hover)" }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      {/* Toolbar */}
      {(title || searchable || actions || exportable) && (
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b flex-wrap" style={{ borderColor: "var(--color-border)", background: "linear-gradient(180deg, rgba(255,255,255,0.35), transparent)" }}>
          <div className="flex items-center gap-3 min-w-0">
            {title && (
              <div className="min-w-0">
                <h3 className="text-sm font-semibold tracking-tight" style={{ color: "var(--color-text)" }}>{title}</h3>
                {subtitle && <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>{subtitle}</p>}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {searchable && (
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} style={{ color: "var(--color-text-muted)" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
                <input
                  type="text"
                  value={globalFilter}
                  onChange={(e) => {
                    setGlobalFilter(e.target.value);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                  placeholder={searchPlaceholder}
                  className="w-56 sm:w-64 pl-9 pr-8 py-2 border rounded-xl text-sm outline-none transition-all"
                  style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)", color: "var(--color-text)" }}
                />
                {globalFilter && (
                  <button
                    onClick={() => setGlobalFilter("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 hover:opacity-70" style={{ color: "var(--color-text-muted)" }}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            )}
            {/* Column visibility */}
            <div ref={columnMenuRef} className="relative">
              <button
                onClick={() => setShowColumnMenu(!showColumnMenu)}
                className="btn-ghost text-xs gap-1.5"
                title="Toggle columns"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v15m6-15v15m-10.875 0h15.75c.621 0 1.125-.504 1.125-1.125V5.625c0-.621-.504-1.125-1.125-1.125H4.125C3.504 4.5 3 5.004 3 5.625v12.75c0 .621.504 1.125 1.125 1.125z" />
                </svg>
                Columns
              </button>
              {showColumnMenu && (
                <div
                  className="absolute right-0 top-full mt-1 w-48 rounded-xl border shadow-lg z-30 py-1"
                  style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
                >
                  {table.getAllLeafColumns().filter((c) => c.getCanSort()).map((column) => {
                    const header = column.columnDef.header;
                    const label = typeof header === "string" ? header : column.id;
                    return (
                      <label
                        key={column.id}
                        className="flex items-center gap-2 px-3 py-1.5 text-xs cursor-pointer transition-colors"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        <input
                          type="checkbox"
                          checked={column.getIsVisible()}
                          onChange={column.getToggleVisibilityHandler()}
                          className="rounded border-surface-300 text-brand-600 focus:ring-brand-500/30"
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
            {exportable && (
              <button onClick={onExport || exportCSV} className="btn-ghost text-xs gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                Export
              </button>
            )}
            {actions}
          </div>
        </div>
      )}

      {/* Selected count */}
      {enableSelection && selectedRows.length > 0 && (
        <div className="flex items-center gap-2 px-5 py-2.5 border-b" style={{ backgroundColor: "rgba(59,130,246,0.06)", borderColor: "rgba(59,130,246,0.12)" }}>
          <span className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>{selectedRows.length} selected</span>
          {onSelectionChange && (
            <button
              onClick={() => onSelectionChange(selectedRows)}
              className="text-xs font-medium ml-auto hover:underline"
              style={{ color: "var(--color-accent)" }}
            >
              Bulk action
            </button>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] cursor-pointer select-none transition-colors hover:text-slate-700 dark:hover:text-slate-200" style={{ color: "var(--color-text-muted)" }}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-1.5">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getIsSorted() && (
                        <svg className="w-3 h-3" style={{ color: "var(--color-accent)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          {header.column.getIsSorted() === "asc" ? (
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                          ) : (
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          )}
                        </svg>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12">
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3 border" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}>
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                      </svg>
                    </div>
                    <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--color-text)" }}>{emptyTitle}</h3>
                    {emptyDescription && <p className="text-xs mb-4 max-w-sm" style={{ color: "var(--color-text-muted)" }}>{emptyDescription}</p>}
                    {emptyAction}
                  </div>
                </td>
              </tr>
            ) : (
                table.getRowModel().rows.map((row, rowIdx) => (
                  <tr
                    key={row.id}
                    onClick={() => handleRowClick(row.original)}
                    style={{
                      borderColor: "var(--color-border)",
                      backgroundColor: row.getIsSelected() ? "rgba(59,130,246,0.05)" : undefined,
                    }}
                    className={`border-b transition-colors ${onRowClick ? "cursor-pointer" : ""} ${editable ? "group" : ""}`}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const isEditing = editable && editingCell?.row === rowIdx && editingCell?.col === cell.column.id;
                      return (
                        <td key={cell.id} className="px-4 py-3" style={{ color: "var(--color-text-secondary)" }}>
                          {isEditing ? (
                            <input
                              autoFocus
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onBlur={() => {
                                if (onCellEdit && editValue !== String(cell.getValue() ?? "")) {
                                  onCellEdit(rowIdx, cell.column.id, editValue);
                                }
                                setEditingCell(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  (e.target as HTMLInputElement).blur();
                                } else if (e.key === "Escape") {
                                  setEditingCell(null);
                                }
                              }}
                              className="w-full px-2 py-1 rounded border text-sm outline-none"
                              style={{
                                backgroundColor: "var(--color-surface)",
                                borderColor: "var(--color-border)",
                                color: "var(--color-text)",
                              }}
                              onClick={(e) => e.stopPropagation()}
                            />
                          ) : (
                            <span
                              onDoubleClick={(e) => {
                                if (editable && cell.column.getCanSort()) {
                                  e.stopPropagation();
                                  setEditingCell({ row: rowIdx, col: cell.column.id });
                                  setEditValue(String(cell.getValue() ?? ""));
                                }
                              }}
                              className={editable ? "cursor-default" : ""}
                            >
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data.length > 0 && (
        <div className="flex items-center justify-between px-5 py-3 border-t" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
              {totalCount
                ? `${totalCount} total`
                : `${table.getFilteredRowModel().rows.length} results`}
            </span>
            {pageSizeOptions.length > 1 && (
              <select
                value={pagination.pageSize}
                onChange={(e) => {
                  setPagination((prev) => ({ ...prev, pageSize: Number(e.target.value), pageIndex: 0 }));
                }}
                className="text-xs border rounded-md px-2 py-1 outline-none focus:ring-2 focus:ring-brand-500/20" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)", color: "var(--color-text-secondary)" }}
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>{size} per page</option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              className="btn-icon !w-7 !h-7"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 19.5l-7.5-7.5 7.5-7.5m-6 15L5.25 12l7.5-7.5" />
              </svg>
            </button>
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="btn-icon !w-7 !h-7"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>

            <div className="flex items-center gap-0.5 mx-1">
              {getPageNumbers(table.getPageCount(), pagination.pageIndex).map((page, i) =>
                page === "..." ? (
                  <span key={`ellipsis-${i}`} className="px-1 text-xs" style={{ color: "var(--color-text-muted)" }}>...</span>
                ) : (
                  <button
                    key={page}
                    onClick={() => table.setPageIndex(Number(page))}
                    style={{ color: "var(--color-text-secondary)" }}
                    className={`w-7 h-7 rounded-md text-xs font-medium transition-colors ${
                      Number(page) === pagination.pageIndex
                        ? "bg-brand-600 text-white shadow-sm"
                        : ""
                    }`}
                  >
                    {Number(page) + 1}
                  </button>
                ),
              )}
            </div>

            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="btn-icon !w-7 !h-7"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
            <button
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              className="btn-icon !w-7 !h-7"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 4.5l7.5 7.5-7.5 7.5m6-15l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


function escapeCSV(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function getPageNumbers(pageCount: number, current: number): (number | string)[] {
  const pages: (number | string)[] = [];
  if (pageCount <= 7) {
    for (let i = 0; i < pageCount; i++) pages.push(i);
  } else {
    pages.push(0);
    if (current > 2) pages.push("...");
    for (let i = Math.max(1, current - 1); i <= Math.min(pageCount - 2, current + 1); i++) {
      pages.push(i);
    }
    if (current < pageCount - 3) pages.push("...");
    pages.push(pageCount - 1);
  }
  return pages;
}
